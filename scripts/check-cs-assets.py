"""List missing runtime inputs. No unpacking, code execution or network access."""

import argparse
import hashlib
from pathlib import Path, PurePosixPath
import sys
import tarfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend/app"))
from cs_assets import missing_files

EXPECTED = "f2b9931b02ba41f9b9421e7d211b06e6d6115d45ba28483c2981ae11fc4fc13c"


def inspect(path):
    names = set()
    with tarfile.open(path, "r:") as archive:
        for entry in archive:
            name = PurePosixPath(entry.name)
            if (
                name.is_absolute()
                or ".." in name.parts
                or not (entry.isfile() or entry.isdir())
            ):
                raise ValueError("Небезопасный элемент архива")
            if entry.isfile():
                if str(name) in names:
                    raise ValueError("Повторяющийся путь в архиве")
                if entry.size > 0:
                    names.add(str(name))
    return names


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="Каталог клиента или cs-assets.tar")
    args = parser.parse_args()
    path = args.source.resolve()
    original = True
    if path.is_dir():

        def present(name):
            file = path / name
            return (
                file.is_file()
                and file.stat().st_size > 0
                and path in file.resolve().parents
            )
    elif path.is_file():
        digest = hashlib.sha256()
        with path.open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024**2), b""):
                digest.update(chunk)
        print(path, path.stat().st_size, digest.hexdigest())
        original = digest.hexdigest() == EXPECTED
        if not original:
            print("SHA-256 отличается от исходного комплекта", file=sys.stderr)
        present = inspect(path).__contains__
    else:
        parser.error("Комплект не найден")
    missing = missing_files(ROOT / "cs", present)
    if missing:
        print(*missing, sep="\n")
        return 1
    print("Обязательные пути найдены. Совместимость проверяется запуском игры.")
    return 0 if original else 2


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (ValueError, OSError, tarfile.TarError) as error:
        raise SystemExit(str(error))
