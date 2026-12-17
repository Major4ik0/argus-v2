"""Offline only. Run after stopping both game services and verifying the mapping."""
import json
import os
import shutil
import sqlite3
import sys
import tempfile
from contextlib import closing
from pathlib import Path
from . import game_profiles as store


def migrate(approved):
    root = store.DB.parent
    root.mkdir(parents=True, exist_ok=True)
    backup = Path(tempfile.mkdtemp(prefix="legacy-", dir=root))
    known = store.names()
    cs = Path(os.environ.get("ARGUS_CS_DATA_DIR",store.DATA/"cs"))/"stats.sqlite"
    tavern = Path(os.environ.get("ARGUS_TAVERN_DATA_DIR",store.DATA/"tavern"))/"leaderboard"
    unresolved = set()
    changed = {}
    files = {}

    def resolve(game, old):
        if old in known:
            return old
        uid = approved.get(game, {}).get(old)
        if uid is None:
            unresolved.add((game, old))
            return old
        identity = store.identity(uid)
        if type(uid) is not int or not identity:
            raise ValueError("Missing destination profile")
        changed[game, old] = uid
        return identity[0]

    def dump(path, obj):
        path.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf-8")

    if store.DB.exists():
        with closing(sqlite3.connect(store.DB)) as db, closing(sqlite3.connect(backup/store.DB.name)) as dst:
            db.backup(dst)
    if tavern.exists():
        shutil.copytree(tavern, backup/"leaderboard")
        for path in (tavern/"matches").glob("*.json"):
            match = json.loads(path.read_text("utf-8"))
            seen = set()
            for entry in match["entries"]:
                key = resolve("tavern", entry["id"])
                if key in seen:
                    raise ValueError("Two seats in the same match")
                seen.add(key)
                if key != entry["id"]:
                    entry["id"] = key
                    files[path] = match
    if cs.is_file():
        with closing(sqlite3.connect(cs)) as db, closing(sqlite3.connect(backup/cs.name)) as dst:
            db.backup(dst)
            with db:
                db.execute("BEGIN IMMEDIATE")
                for (old,) in db.execute("SELECT DISTINCT account FROM results").fetchall():
                    key = resolve("cs", old)
                    if key != old:
                        db.execute("UPDATE results SET account=? WHERE account=?", (key,old))
    for path, match in files.items():
        temp = path.with_suffix(".migrating")
        dump(temp, match)
        temp.replace(path)
    # Tavern regenerates leaderboard.json from immutable match IDs at startup.
    dump(backup/"report.json", dict(unresolved=sorted(unresolved),
         migrated=[[game, old, uid] for (game,old),uid in changed.items()]))
    return backup


if __name__ == "__main__":
    print(migrate(json.loads(Path(sys.argv[1]).read_text("utf-8-sig")) if len(sys.argv)>1 else {}))

