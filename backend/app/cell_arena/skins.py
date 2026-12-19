"""Transactional catalog in the existing Argus data mount."""

import hashlib
import json
import sqlite3
import uuid
from contextlib import closing, contextmanager
from pathlib import Path

FACTORY = Path(__file__).with_name("factory")
DATA = Path(__file__).resolve().parents[2] / "data/cell-arena/skins"
QUOTA = 256 << 20


def put(db, key, title, texture, thumb):
    version = hashlib.sha256(texture + thumb).hexdigest()
    db.execute("INSERT OR IGNORE INTO images VALUES(?,?,?)", (version, texture, thumb))
    db.execute(
        "INSERT OR REPLACE INTO skins VALUES(?,?,?,COALESCE((SELECT enabled FROM skins WHERE id=?),1))",
        (key, title, version, key),
    )
    db.execute("DELETE FROM images WHERE hash NOT IN (SELECT hash FROM skins)")
    if usage(db) > QUOTA:
        raise ValueError("Исчерпана квота скинов")
    return key


def usage(db):
    return db.execute(
        "SELECT COALESCE(SUM(length(texture)+length(thumb)),0) FROM images"
    ).fetchone()[0]


def restore(db, key=None):
    catalog = json.loads((FACTORY / "catalog.json").read_text())
    for item in ([key] if key else catalog):
        put(
            db,
            item,
            catalog[item],
            (FACTORY / f"{item}.png").read_bytes(),
            (FACTORY / f"{item}-128.png").read_bytes(),
        )
        db.execute("UPDATE skins SET enabled=1 WHERE id=?", (item,))


@contextmanager
def connection(write=False):
    DATA.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DATA / "catalog.sqlite", timeout=4)) as db, db:
        db.row_factory = sqlite3.Row
        if write or db.execute("PRAGMA user_version").fetchone()[0] == 0:
            db.execute("BEGIN IMMEDIATE")
            if db.execute("PRAGMA user_version").fetchone()[0] == 0:
                db.execute(
                    "CREATE TABLE images(hash TEXT PRIMARY KEY,texture BLOB NOT NULL,thumb BLOB NOT NULL)"
                )
                db.execute(
                    "CREATE TABLE skins(id TEXT PRIMARY KEY,title TEXT NOT NULL,hash TEXT NOT NULL,enabled INTEGER NOT NULL)"
                )
                db.execute(
                    "CREATE TABLE choices(account INTEGER PRIMARY KEY,skin TEXT NOT NULL)"
                )
                db.execute(
                    "CREATE TABLE audit(actor INTEGER,action TEXT,skin TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP)"
                )
                restore(db)
                db.execute("PRAGMA user_version=1")
        yield db


def listing(db, admin=False):
    return [
        dict(row)
        for row in db.execute(
            """SELECT id,title,skins.hash,enabled,
        length(texture)+length(thumb) AS bytes FROM skins JOIN images USING(hash)
        WHERE enabled OR ? ORDER BY title,id""",
            (admin,),
        )
    ]


def choose(db, uid, key):
    if (
        key
        and not db.execute(
            "SELECT 1 FROM skins WHERE id=? AND enabled", (key,)
        ).fetchone()
    ):
        raise ValueError("Скин недоступен")
    db.execute("INSERT OR REPLACE INTO choices VALUES(?,?)", (uid, key))


def selected(db, uid):
    row = db.execute(
        """SELECT skins.id,hash FROM choices JOIN skins ON choices.skin=skins.id
                        WHERE account=? AND enabled""",
        (uid,),
    ).fetchone()
    return dict(row) if row else None


def delete(db, key):
    if not db.execute("DELETE FROM skins WHERE id=?", (key,)).rowcount:
        raise KeyError(key)
    db.execute("DELETE FROM choices WHERE skin=?", (key,))
    db.execute("DELETE FROM images WHERE hash NOT IN (SELECT hash FROM skins)")


def new_id():
    return uuid.uuid4().hex
