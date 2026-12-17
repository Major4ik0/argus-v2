"""Static manifest shared by the process supervisor and the offline checker."""

import re
from pathlib import Path


def required_files(root: Path) -> list[str]:
    required = [
        "public/game.dat",
        "public/files.json",
        "public/dust.bmp",
        "vendor/xash/package.json",
    ]
    required.extend(
        "vendor/xash/dist/" + name
        for name in (
            "xash.wasm",
            "libref_webgl2.wasm",
            "filesystem_stdio.wasm",
            "libmenu.wasm",
            "valve/extras.pk3",
        )
    )
    required.extend(
        "vendor/cs/" + name + "_emscripten_wasm32.wasm"
        for name in ("cl_dlls/client", "cl_dlls/menu", "dlls/cs")
    )
    # Keep the map list in the engine, avoiding a second hard-coded catalogue.
    rules = (root / "src/rules.ts").read_text()
    match = re.search(r"export const maps\s*=\s*\[([^]]+)\]", rules)
    maps = re.findall(r'["\']([a-z0-9_]+)["\']', match[1]) if match else []
    required.extend(
        f"public/maps/{name}.{ext}" for name in maps for ext in ("bsp", "bmp", "nav")
    )
    if not maps:
        raise ValueError("Missing CS map list")
    return required


# Both the browser bundle and dedicated.ts import this module without a suffix.
ENTRY_POINTS = tuple(
    "vendor/xash/dist/index" + suffix
    for suffix in ("", ".js", ".mjs", ".ts", ".cjs", ".mts", ".tsx", ".jsx")
)


def missing_files(root: Path, present) -> list[str]:
    missing = [name for name in required_files(root) if not present(name)]
    if not any(map(present, ENTRY_POINTS)):
        missing.append("vendor/xash/dist/index (точка входа для Bun)")
    return missing
