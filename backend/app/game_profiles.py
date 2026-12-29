"""Private, transactional gaming identities. Only the proxy sees account IDs."""
import re
import sqlite3
import unicodedata
import uuid
from contextlib import contextmanager, closing
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / "data"
DB = DATA / "game-manager" / "profiles.sqlite"
SCHEMA = """
CREATE TABLE IF NOT EXISTS profiles(
 uid INTEGER PRIMARY KEY, public TEXT UNIQUE NOT NULL, nick TEXT NOT NULL, folded TEXT UNIQUE NOT NULL,
 changes INTEGER NOT NULL DEFAULT 0, changed TEXT, grantor INTEGER, grant_request INTEGER,
 revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS requests(
 id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, reason TEXT NOT NULL, desired TEXT,
 status TEXT NOT NULL DEFAULT 'pending', created TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX IF NOT EXISTS single_pending ON requests(uid) WHERE status='pending';
CREATE TABLE IF NOT EXISTS audit(
 id INTEGER PRIMARY KEY, uid INTEGER NOT NULL, actor INTEGER NOT NULL, action TEXT NOT NULL,
 old TEXT, new TEXT, grantor INTEGER, request INTEGER, at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS audit_user ON audit(uid,id);
CREATE TABLE IF NOT EXISTS games(game TEXT PRIMARY KEY,title TEXT NOT NULL,source TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS results(game TEXT,event TEXT,uid INTEGER,points INTEGER,won INTEGER,
 source TEXT,at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(game,event,uid));
CREATE TABLE IF NOT EXISTS events(game TEXT,event TEXT,source TEXT,digest TEXT,
 at TEXT DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(game,event));
"""


@contextmanager
def connection(write=False):
    DB.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB, timeout=4)) as db:
        db.row_factory = sqlite3.Row
        if not db.execute("PRAGMA user_version").fetchone()[0]:
            db.executescript(SCHEMA + "PRAGMA user_version=1;")
        with db:
            if write:
                db.execute("BEGIN IMMEDIATE")
            yield db


def normalize(raw):
    nick = unicodedata.normalize("NFKC", raw).strip(" ")
    if not re.fullmatch(r"[a-zA-Zа-яА-ЯёЁ0-9][a-zA-Zа-яА-ЯёЁ0-9_-]{2,15}", nick):
        raise ValueError("Нужно от 3 до 16 букв, цифр, дефисов или подчёркиваний без пробелов")
    folded = nick.casefold()
    key = re.sub("[-_]", "", folded).translate(str.maketrans("аесорхуктмв0134", "aecopxyktmbolea"))
    if re.match(r"(root|admin|system|server|argus|moderator|bot|бот|админ|систем|сервер|аргус)", key) or re.match(
        r"(бот|админ|систем|сервер|аргус|модератор)", folded
    ):
        raise ValueError("Служебное имя недоступно")
    return nick, folded


def get(uid, admin=False):
    with connection() as db:
        p = db.execute("SELECT * FROM profiles WHERE uid=?", (uid,)).fetchone()
        result = dict(nick=p["nick"] if p else None, changes=p["changes"] if p else 0,
                      revision=p["revision"] if p else 0, grant=bool(p and p["grantor"]),
                      changed=p["changed"] if p else None)
        req = db.execute("SELECT * FROM requests WHERE uid=? ORDER BY id DESC LIMIT 1", (uid,)).fetchone()
        result["request"] = {k: req[k] for k in ("id","desired","reason","status","created")} if req else None
        if admin:
            result["snoki"] = snoki_role(db, uid)
            for name in ("audit","requests"):
                result[name] = [dict(r) for r in db.execute(
                    f"SELECT * FROM {name} WHERE uid=? ORDER BY id DESC", (uid,))]
        return result


def change(uid, actor, action, revision, name="", reason="", request_id=None, *, root=False):
    if (action in ("choose","request") and actor != uid) or (action not in ("choose","request") and not root):
        raise PermissionError()
    with connection(True) as db:
        p = db.execute("SELECT * FROM profiles WHERE uid=?", (uid,)).fetchone()
        if revision != (p["revision"] if p else 0):
            raise ValueError("Профиль изменён. Обновите страницу")
        if not p and action != "choose":
            raise ValueError("Сначала выберите имя")
        old = new = grantor = None
        if action == "choose":
            request_id = None
            new, folded = normalize(name)
            if p:
                old, grantor, request_id = p["nick"], p["grantor"], p["grant_request"]
                if not grantor or folded == p["folded"]:
                    raise ValueError("Для смены нужно разрешение и другое имя")
                db.execute("""UPDATE profiles SET nick=?, folded=?, changes=changes+1,
                    changed=CURRENT_TIMESTAMP, grantor=NULL, grant_request=NULL WHERE uid=?""",(new,folded,uid))
            else:
                db.execute("INSERT INTO profiles(uid,public,nick,folded) VALUES(?,?,?,?)",
                           (uid,str(uuid.uuid4()),new,folded))
        elif action == "request":
            reason = reason.strip()
            if not reason or len(reason)>300 or not reason.isprintable() or p["grantor"]:
                raise ValueError("Нужна причина до 300 символов и отсутствие действующего разрешения")
            desired = normalize(name)[0] if name else None
            request_id = db.execute("INSERT INTO requests(uid,reason,desired) VALUES(?,?,?)",
                                    (uid,reason,desired)).lastrowid
        elif action in ("approve","reject","grant","revoke"):
            pending = db.execute("SELECT id FROM requests WHERE uid=? AND status='pending'",(uid,)).fetchone()
            if action in ("approve","reject") and (not pending or pending[0]!=request_id):
                raise ValueError("Заявка уже обработана")
            if action == "revoke" and not p["grantor"]:
                raise ValueError("Нет разрешения")
            request_id = pending[0] if pending else p["grant_request"]
            if pending:
                db.execute("UPDATE requests SET status=? WHERE id=?",
                           ("rejected" if action=="reject" else "approved",request_id))
            grantor = actor if action in ("grant","approve") else None
            db.execute("UPDATE profiles SET grantor=?,grant_request=? WHERE uid=?",
                       (grantor,request_id if grantor else None,uid))
        else:
            raise ValueError("Неизвестное действие")
        if p:
            db.execute("UPDATE profiles SET revision=revision+1 WHERE uid=?",(uid,))
        db.execute("""INSERT INTO audit(uid,actor,action,old,new,grantor,request)
                      VALUES(?,?,?,?,?,?,?)""",(uid,actor,action,old,new,grantor,request_id))
    return get(uid,root)


def identity(uid):
    with connection() as db:
        row=db.execute("SELECT public,nick FROM profiles WHERE uid=?",(uid,)).fetchone()
        return tuple(row) if row else None


def directory():
    with connection() as db:
        return [dict(row) for row in db.execute("""SELECT p.*,r.status,r.id request_id
            FROM profiles p LEFT JOIN requests r ON r.id=(
            SELECT max(id) FROM requests WHERE uid=p.uid)""")]


def names():
    with connection() as db:
        return dict(db.execute("SELECT public,nick FROM profiles"))


def snoki_role(db, uid):
    row = db.execute("SELECT new FROM audit WHERE uid=? AND action='snoki' ORDER BY id DESC LIMIT 1", (uid,)).fetchone()
    return row[0] if row else "player"


def snoki_public(public):
    with connection() as db:
        row = db.execute("SELECT uid FROM profiles WHERE public=?", (public,)).fetchone()
        return snoki_role(db, row[0]) if row else "player"


def set_snoki(uid, actor, role, revision):
    if role not in ("player", "vip", "admin"):
        raise ValueError("Недопустимая роль")
    with connection(True) as db:
        old = snoki_role(db, uid)
        if not db.execute("UPDATE profiles SET revision=revision+1 WHERE uid=? AND revision=?", (uid, revision)).rowcount:
            raise ValueError("Обновите профиль игрока")
        db.execute("INSERT INTO audit(uid,actor,action,old,new) VALUES(?,?,'snoki',?,?)", (uid, actor, old, role))
