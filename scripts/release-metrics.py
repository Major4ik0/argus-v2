#!/usr/bin/env python3
"""Collect comparable Docker release measurements and maintain the release table."""
import argparse
import base64
import json
import os
import re
import subprocess
import tarfile
import time
from pathlib import Path

CATALOG = "docs/RELEASE-METRICS.md"
TABLE_END = "<!-- release-metrics-end -->"
PROTOCOL = "argus-smoke-v1"
SIZE_FIELDS = ("archive_bytes", "image_bytes")


def gh(*arguments, data=None):
    return subprocess.check_output(
        ["gh", *arguments], input=None if data is None else json.dumps(data),
        text=True,
    )


def api(resource, *options, data=None):
    return json.loads(gh("api", resource, *options, data=data))


def version(tag):
    return tuple(map(int, tag[1:].split("."))) if re.fullmatch(r"v\d+(?:\.\d+){3,4}", tag or "") else ()


def previous_release(repo, tag):
    releases = api(f"repos/{repo}/releases?per_page=100", "--paginate", "--slurp")
    candidates = [release for page in releases for release in page
                  if not release["draft"] and not release["prerelease"] and release["published_at"]
                  and () < version(release["tag_name"]) < version(tag)]
    return max(candidates, key=lambda release: version(release["tag_name"]), default=None)


def asset_size(release, name):
    return next((asset["size"] for asset in release["assets"] if asset["name"] == name), None)


def layers(archive):
    sizes = {}
    manifest = None
    with tarfile.open(archive, "r|gz") as stream:
        for member in stream:
            if member.isfile():
                sizes[member.name] = member.size
                if member.name == "manifest.json":
                    manifest = json.load(stream.extractfile(member))
    if not manifest or len(manifest) != 1:
        raise ValueError("Expected a single-image Docker save archive")
    return [sizes[name] for name in manifest[0]["Layers"]]


def delta(now, before):
    if before is None:
        return None
    return {"bytes": now - before, "percent": round((now - before) * 100 / before, 6) if before else None}


def growth_notes(repo, previous, older, current, sha):
    notes = []
    previous_layers = older.get("save_layer_member_bytes")
    if previous_layers and len(previous_layers) == len(current):
        changes = sorted(
            ((new - prior, index) for index, (prior, new) in enumerate(zip(previous_layers, current), 1)),
            reverse=True,
        )
        additions = [f"слой {index} +{size:,} байт" for size, index in changes if size > 0][:3]
        if additions:
            notes.append("Крупнейшие положительные изменения по позициям слоёв в архиве: " + ", ".join(additions))
    if not notes:
        notes.append("Сопоставимых данных по слоям недостаточно для определения вклада отдельных слоёв")
    try:
        comparison = api(f"repos/{repo}/compare/{previous['tag_name']}...{sha}?per_page=100")
        changed = [entry["filename"] for entry in comparison.get("files", [])]
        packaging = [name for name in changed if name == "Dockerfile" or name == ".dockerignore"
                     or name.endswith(("requirements.txt", "package.json", "package-lock.json"))]
        if packaging:
            notes.append("Изменения сборки и зависимостей для проверки: " + ", ".join(packaging[:8]))
        buckets = sorted({name.split("/")[0] for name in changed})
        if buckets:
            notes.append("Области изменённых файлов: " + ", ".join(buckets[:10]))
    except subprocess.CalledProcessError:
        notes.append("GitHub не предоставил сравнение исходников")
    return notes


def summary(metrics):
    smoke = metrics["smoke"]
    rows = [
        ("Архив tar.gz, байт", metrics["archive_bytes"]),
        ("Docker image inspect, байт", metrics["image_bytes"]),
        ("Артефакт Actions, байт", metrics["actions_artifact_bytes"]),
        ("Запуск до готовности, мс", smoke["startup_ms"]),
    ]
    for key, label in (("idle", "Простой"), ("load", "Нагрузка")):
        values = smoke[key]
        rows.extend([
            (f"{label}: RAM, среднее / пик, байт",
             f'{values["ram_mean_bytes"]} / {values["ram_peak_sample_bytes"]}'),
            (f"{label}: CPU, среднее / пик, % одного ядра",
             f'{values["cpu_mean_percent_one_core"]} / {values["cpu_peak_percent_one_core"]}'),
        ])
    body = ["## Метрики Docker", "", "| Показатель | Значение |", "| --- | ---: |"]
    body.extend(f"| {label} | {value} |" for label, value in rows)
    previous = metrics["previous_release"]
    if previous:
        body.extend(["", f"Сравнение с {previous['tag']}.", ""])
        for field, label in zip(SIZE_FIELDS, ("Архив", "Образ")):
            change = metrics["change"][field]
            if change and change["percent"] is not None:
                body.append(f"- {label} {change['bytes']:+d} байт ({change['percent']:+.4f}%).")
            else:
                body.append(f"- {label}: историческое измерение недоступно.")
    if metrics["growth_warning"]:
        body.extend(["", "> Размер вырос более чем на 5%. " + ". ".join(metrics["growth_notes"]) + "."])
    body.extend(["", "Методика: `argus-smoke-v1`. Метрики относятся к контейнеру АРГУСа без внешних моделей и пользовательских данных."])
    return "\n".join(body) + "\n"


def collect(args):
    repo, sha = os.environ["GITHUB_REPOSITORY"], os.environ["GITHUB_SHA"]
    archive = Path(args.archive)
    smoke = json.loads(Path(args.smoke).read_text(encoding="utf-8"))
    inspected = subprocess.check_output(["docker", "image", "inspect", "--format", "{{.Size}}", args.image], text=True)
    artifact = api(f"repos/{repo}/actions/artifacts/{args.artifact}")
    previous = previous_release(repo, args.tag)
    older = {}
    if previous and asset_size(previous, "release-metrics.json"):
        older = json.loads(gh("release", "download", previous["tag_name"], "--repo", repo,
                              "--pattern", "release-metrics.json", "--output", "-"))
    elif previous:
        # New releases keep JSON in Actions only. Use the committed byte count.
        prefix = "| [`" + previous["tag_name"] + "`]"
        for line in Path(CATALOG).read_text(encoding="utf-8").splitlines():
            if line.startswith(prefix):
                size = line.split("|")[4].replace(" ", "")
                if size.isdigit():
                    older["image_bytes"] = int(size)
                break
    current = {
        "schema_version": 1, "methodology": PROTOCOL, "tag": args.tag, "commit": sha,
        "run_id": os.environ.get("GITHUB_RUN_ID"), "runner_image": os.environ.get("ImageVersion"),
        "archive_bytes": archive.stat().st_size, "image_bytes": int(inspected),
        "actions_artifact_bytes": artifact["size_in_bytes"], "smoke": smoke,
        "save_layer_member_bytes": layers(archive),
    }
    baseline = None
    if previous:
        tag = previous["tag_name"]
        baseline = {"tag": tag, "archive_bytes": asset_size(previous, f"argus_{tag}.tar.gz"), "image_bytes": older.get("image_bytes")}
    current["previous_release"] = baseline
    current["change"] = {field: delta(current[field], baseline[field] if baseline else None) for field in SIZE_FIELDS}
    warning = bool(baseline and any(baseline[field] is not None and current[field] * 100 > baseline[field] * 105
                                    for field in SIZE_FIELDS))
    current["growth_warning"] = warning
    current["growth_notes"] = growth_notes(repo, previous, older, current["save_layer_member_bytes"], sha) if warning else []
    if warning:
        print("::warning title=Docker size growth::Размер вырос более чем на 5%. См. сводку и release-metrics.json.")
    Path("release-metrics.json").write_text(json.dumps(current, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    Path("release-metrics-summary.md").write_text(summary(current), encoding="utf-8")
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as file:
            file.write(summary(current))


def table_row(metrics):
    smoke = metrics["smoke"]
    idle, load = smoke["idle"], smoke["load"]
    changes = []
    for field in SIZE_FIELDS:
        change = metrics["change"][field]
        changes.append(f'{change["bytes"]:+d} ({change["percent"]:+.4f}%)' if change and change["percent"] is not None else "—")
    values = [
        f'[`{metrics["tag"]}`](https://github.com/{os.environ["GITHUB_REPOSITORY"]}/releases/tag/{metrics["tag"]})',
        metrics["actions_artifact_bytes"], metrics["archive_bytes"], metrics["image_bytes"],
        *changes, smoke["startup_ms"], idle["ram_mean_bytes"], load["ram_mean_bytes"],
        f'{idle["cpu_mean_percent_one_core"]:.2f} / {idle["cpu_peak_percent_one_core"]:.2f}',
        f'{load["cpu_mean_percent_one_core"]:.2f} / {load["cpu_peak_percent_one_core"]:.2f}',
        metrics["methodology"],
    ]
    return "| " + " | ".join(map(str, values)) + " |"


def update_catalog(original, metrics):
    if original.count(TABLE_END) != 1:
        raise ValueError(f"{CATALOG} must contain one table end marker")
    tag = metrics["tag"]
    lines = [line for line in original.splitlines() if not line.startswith(f"| [`{tag}`](")]
    lines.insert(lines.index(TABLE_END), table_row(metrics))
    return "\n".join(lines) + "\n"


def update_readme(original, metrics, *, preview=False):
    repo = os.environ["GITHUB_REPOSITORY"]
    tag = metrics["tag"]
    url = f"https://github.com/{repo}/releases/tag/{tag}"
    if preview:
        previous = metrics["previous_release"]["tag"]
        version_text = (
            f"**Опубликован [`{previous}`](https://github.com/{repo}/releases/tag/{previous})**"
            f" · **[`{tag}` на ревью](https://github.com/{repo}/pull/20)**"
        )
        source = f"Измерения сборки [`{tag}` в CI](https://github.com/{repo}/actions/runs/{metrics['run_id']})."
        availability = f"Сессии и предыдущие функции Admin 2.0 опубликованы в {previous}. Network Manager входит в {tag}, который проходит независимое ревью."
    else:
        version_text = f"**Опубликован [`{tag}`]({url})**"
        source = f"Измерения опубликованного [`{tag}`]({url})."
        availability = f"В таблице перечислены функции, доступные в опубликованном {tag}."
    smoke = metrics["smoke"]
    idle, load = smoke["idle"], smoke["load"]

    def integer(number):
        return f"{number:,}".replace(",", " ")

    def decimal(number, places=2):
        return f"{number:.{places}f}".replace(".", ",")

    lines = [
        source + " Лабораторный Docker smoke с синтетическими данными.",
        "",
        "| Показатель | Значение |",
        "| --- | ---: |",
        f"| Сжатый архив `tar.gz` | {integer(metrics['archive_bytes'])} байт |",
        f"| Распакованный образ (`docker image inspect`) | {integer(metrics['image_bytes'])} байт |",
        f"| Артефакт GitHub Actions | {integer(metrics['actions_artifact_bytes'])} байт |",
        f"| Запуск до готовности | {decimal(smoke['startup_ms'] / 1000, 3)} с |",
        f"| Средняя RAM в простое / под нагрузкой | {decimal(idle['ram_mean_bytes'] / 2**20, 1)} / "
        f"{decimal(load['ram_mean_bytes'] / 2**20, 1)} МиБ |",
        f"| CPU под нагрузкой, среднее / пик | {decimal(load['cpu_mean_percent_one_core'])} / "
        f"{decimal(load['cpu_peak_percent_one_core'])}% одного ядра |",
    ]

    def replace(name, value, text):
        first, last = f"<!-- release-{name}:start -->", f"<!-- release-{name}:end -->"
        if text.count(first) != 1 or text.count(last) != 1:
            raise ValueError(f"README.md must contain one pair of {name} markers")
        start, end = text.index(first), text.index(last)
        if start >= end:
            raise ValueError(f"Invalid order of {name} markers in README.md")
        return text[:start + len(first)] + "\n\n" + value + "\n\n" + text[end:]

    rendered = replace("version", version_text, original)
    rendered = replace("availability", availability, rendered)
    return replace("metrics", "\n".join(lines), rendered)


def write_catalog_file(path, transform, metrics):
    repo = os.environ["GITHUB_REPOSITORY"]
    branch = os.environ["GITHUB_REF_NAME"]
    resource = f"repos/{repo}/contents/{path}"
    for attempt in range(3):
        file = api(f"{resource}?ref={branch}")
        original = base64.b64decode(file["content"]).decode("utf-8")
        updated = transform(original, metrics)
        if updated == original:
            return
        try:
            api(resource, "--method", "PUT", "--input", "-", data={
                "message": f"Record {path} metrics for {metrics['tag']} [skip ci]",
                "branch": branch, "sha": file["sha"], "content": base64.b64encode(updated.encode()).decode(),
            })
            return
        except subprocess.CalledProcessError:
            if attempt == 2:
                raise
            time.sleep(2)


def catalog(_args):
    metrics = json.loads(Path("release-metrics.json").read_text(encoding="utf-8"))
    write_catalog_file(CATALOG, update_catalog, metrics)
    write_catalog_file("README.md", update_readme, metrics)


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="command", required=True)
    command = commands.add_parser("collect")
    for option in ("tag", "image", "archive", "smoke", "artifact"):
        command.add_argument("--" + option, required=True)
    command.set_defaults(run=collect)
    commands.add_parser("catalog").set_defaults(run=catalog)
    args = parser.parse_args()
    args.run(args)


if __name__ == "__main__":
    main()
