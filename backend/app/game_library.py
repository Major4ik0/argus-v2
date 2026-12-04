"""Private on-disk storage for the game hub."""
import fcntl
import json
import os
import re
import zlib
from contextlib import contextmanager
from html.parser import HTMLParser
from io import BytesIO
from pathlib import Path, PurePosixPath
from tempfile import NamedTemporaryFile, TemporaryDirectory
from uuid import UUID, uuid4
from zipfile import BadZipFile, ZIP_DEFLATED, ZIP_STORED, ZipFile

DATA_DIR = Path(os.environ.get(
    "ARGUS_HTML_GAMES_DIR", Path(__file__).resolve().parents[1] / "data" / "html-games",
))
HTML_LIMIT = 10 * 1024 * 1024
ZIP_LIMIT = 50 * 1024 * 1024
EXPANDED_LIMIT = 200 * 1024 * 1024
MEMBER_LIMIT = 50 * 1024 * 1024
METADATA_LIMIT = 128 * 1024
FILENAME_VERSION = re.compile(r"(?:^|[\s_-])v?(\d+(?:\.\d+){1,3}(?:[-+][\w.-]+)?)$", re.I)


class GameFormatError(ValueError):
    pass


class VersionMeta(HTMLParser):
    version: str | None = None

    def handle_starttag(self, tag, attrs):
        if tag == "meta":
            fields = dict(attrs)
            if (fields.get("name") or "").lower() in ("version", "game-version"):
                self.version = self.version or _version(fields.get("content"))


def _version(value):
    if isinstance(value, str):
        value = value.strip()
        if 0 < len(value) <= 64 and value.isprintable():
            return value
    return None


def _html_version(data: bytes):
    parser = VersionMeta()
    try:
        parser.feed(data[:METADATA_LIMIT].decode("utf-8-sig", errors="replace"))
    except AssertionError:
        return None
    return parser.version


def _validate_html(data: bytes) -> bytes:
    try:
        html = data.decode("utf-8-sig")
    except UnicodeDecodeError as error:
        raise GameFormatError("Сохраните HTML-файл в кодировке UTF-8") from error
    if not html.strip() or "\0" in html:
        raise GameFormatError("HTML-файл пуст или повреждён")
    return html.encode("utf-8")


def valid_member_path(name: str) -> bool:
    return all(
        part not in ("", ".", "..") and ":" not in part
        and "\\" not in part and part.isprintable()
        for part in name.split("/")
    )


def _inspect_zip(payload: bytes) -> tuple[str, str | None]:
    try:
        with ZipFile(BytesIO(payload)) as archive:
            members = archive.infolist()
            if len(members) > 1000 or sum(info.file_size for info in members) > EXPANDED_LIMIT:
                raise GameFormatError("В ZIP допустимо до 1000 записей и 200 МБ после распаковки")
            files = {}
            names = set()
            for info in members:
                name = info.orig_filename.removesuffix("/")
                if not valid_member_path(name) or name in names:
                    raise GameFormatError("ZIP содержит недопустимые или повторяющиеся пути")
                names.add(name)
                mode = (info.external_attr >> 16) & 0o170000
                if (
                    mode not in (0, 0o100000, 0o040000)
                    or info.flag_bits & 1
                    or info.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                    or info.file_size > MEMBER_LIMIT
                ):
                    raise GameFormatError("ZIP содержит неподдерживаемый тип файла или файл свыше 50 МБ")
                if not info.is_dir():
                    files[name] = info.file_size

            entry = "index.html"
            if entry not in files:
                candidates = [name for name in files if name.count("/") == 1 and name.endswith("/index.html")]
                if len(candidates) != 1:
                    raise GameFormatError("Добавьте index.html в корень ZIP или в одну папку верхнего уровня")
                entry = candidates[0]
            if files[entry] > HTML_LIMIT:
                raise GameFormatError("Файл index.html должен быть не больше 10 МБ")
            html = _validate_html(archive.read(entry))
            if archive.testzip() is not None:
                raise GameFormatError("ZIP содержит повреждённые файлы")

            prefix = entry.removesuffix("index.html")
            for filename in ("game.json", "manifest.json", "package.json"):
                candidate = prefix + filename
                if 0 < files.get(candidate, 0) <= METADATA_LIMIT:
                    try:
                        manifest = json.loads(archive.read(candidate).decode("utf-8-sig"))
                    except (UnicodeDecodeError, ValueError, RecursionError):
                        continue
                    if isinstance(manifest, dict) and (detected := _version(manifest.get("version"))):
                        return entry, detected
            return entry, _html_version(html)
    except (BadZipFile, EOFError, RuntimeError, OSError, zlib.error) as error:
        raise GameFormatError("Не удалось прочитать ZIP-архив") from error


def prepare_game(filename: str, payload: bytes) -> tuple[dict, bytes]:
    stem, _, suffix = filename.rpartition(".")
    stem = stem.strip()
    kind = suffix.lower()
    if (
        kind not in ("html", "zip") or not 1 <= len(stem) <= 120
        or not stem.isprintable() or "/" in stem or "\\" in stem
    ):
        raise GameFormatError("Выберите файл .html или .zip с допустимым названием")

    if kind == "zip":
        entry, detected = _inspect_zip(payload)
    else:
        payload = _validate_html(payload)
        entry, detected = "index.html", _html_version(payload)

    if detected is None and (match := FILENAME_VERSION.search(stem)):
        detected = _version(match[1])
    return {"title": stem, "kind": kind, "entry": entry, "detected": detected}, payload


@contextmanager
def _write_lock():
    DATA_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
    with (DATA_DIR / ".catalog-lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        yield


def _path(game_id: UUID) -> Path:
    return DATA_DIR / str(game_id)


def get_game(game_id: UUID) -> dict:
    directory = _path(game_id)
    try:
        info = json.loads((directory / "game.json").read_text(encoding="utf-8"))
    except FileNotFoundError:
        # HTML games saved by previous versions have an index and a separate title.
        title = (directory / "title.txt").read_text(encoding="utf-8")
        info = {
            "title": title, "kind": "html", "entry": "index.html",
            "revision": None, "detected": None, "manual_version": None,
        }
    return {**info, "id": str(game_id)}


def public_game(info: dict) -> dict:
    return {
        "id": info["id"], "title": info["title"], "kind": info["kind"],
        "version": info["manual_version"] or info["detected"],
        "manual_version": info["manual_version"],
    }


def list_games() -> list[dict]:
    entries = []
    for path in DATA_DIR.glob("*"):
        try:
            game_id = UUID(path.name)
        except ValueError:
            continue
        if str(game_id) != path.name:
            continue
        try:
            info = get_game(game_id)
            updated = path.stat().st_mtime_ns
        except FileNotFoundError:
            continue
        entries.append((updated, path.name, public_game(info)))
    entries.sort(reverse=True)
    return [info for _, _, info in entries]


def _write_metadata(directory: Path, info: dict) -> None:
    file = NamedTemporaryFile(dir=directory, prefix=".metadata-", delete=False)
    path = Path(file.name)
    try:
        with file:
            file.write(json.dumps(info, ensure_ascii=False).encode("utf-8"))
        path.replace(directory / "game.json")
    finally:
        path.unlink(missing_ok=True)


def save_game(game_id: UUID | None, info: dict, payload: bytes, title: str | None, version: str | None) -> dict:
    with _write_lock():
        previous = get_game(game_id) if game_id else None
        game_id = game_id or uuid4()
        directory = _path(game_id)
        revision = uuid4().hex
        extension = info["kind"]
        info = {
            **info, "title": title or (previous or info)["title"],
            "revision": revision, "manual_version": version, "id": str(game_id),
        }
        with TemporaryDirectory(dir=DATA_DIR, prefix=".upload-") as temp:
            staged = Path(temp)
            filename = f"{revision}.{extension}"
            (staged / filename).write_bytes(payload)
            if previous is None:
                _write_metadata(staged, info)
                staged.rename(directory)
            else:
                (staged / filename).rename(directory / filename)
                try:
                    _write_metadata(directory, info)
                except OSError:
                    (directory / filename).unlink(missing_ok=True)
                    raise
                old_file = payload_path(game_id, previous)
                # The pointer has been committed. Cleanup is independent of the update.
                try:
                    old_file.unlink(missing_ok=True)
                except OSError:
                    pass
        return public_game(info)


def edit_game(game_id: UUID, title: str, version: str | None) -> dict:
    with _write_lock():
        info = get_game(game_id)
        info.update(title=title, manual_version=version)
        _write_metadata(_path(game_id), info)
        return public_game(info)


def remove_game(game_id: UUID) -> None:
    with _write_lock(), TemporaryDirectory(dir=DATA_DIR, prefix=".delete-") as directory:
        _path(game_id).rename(Path(directory) / "game")


def payload_path(game_id: UUID, info: dict) -> Path:
    revision = info["revision"]
    return _path(game_id) / (f"{revision}.{info['kind']}" if revision else "index.html")


def read_zip_asset(game_id: UUID, revision: str, resource: str) -> bytes:
    info = get_game(game_id)
    if info["kind"] != "zip" or info["revision"] != revision or not valid_member_path(resource):
        raise FileNotFoundError(resource)
    with ZipFile(payload_path(game_id, info)) as archive:
        item = archive.getinfo(resource)
        if item.is_dir() or item.file_size > MEMBER_LIMIT:
            raise FileNotFoundError(resource)
        raw = archive.read(item)
        if resource.lower().endswith((".html", ".htm")):
            return _validate_html(raw)
        return raw
