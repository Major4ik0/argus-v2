"""Only trusted server adapters can register and publish scores. No HTTP write API."""
import hashlib
import hmac
import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path
from . import game_profiles as store


def register(game, title, source):
    if not game or game in ("cs","tavern") or not source:
        raise ValueError("Invalid game")
    with store.connection(True) as db:
        row=db.execute("SELECT source FROM games WHERE game=?",(game,)).fetchone()
        if row and row[0]!=source:
            raise PermissionError()
        db.execute("INSERT OR REPLACE INTO games VALUES(?,?,?)",(game,title,source))


def submit_v1(payload: bytes, signature: str, keys: dict):
    if len(payload)>65536:
        raise ValueError("Oversized event")
    event=json.loads(payload)
    source=event["source"]
    if not keys.get(source) or not hmac.compare_digest(
        hmac.digest(keys[source],payload,"sha256").hex(), signature
    ):
        raise PermissionError()
    game, event_id=event["game_id"],event["event_id"]
    rows=event["players"]
    if (event.get("administrative") or event.get("aborted") or event.get("version")!=1 or event.get("status")!="finished" or
        not isinstance(event_id,str) or not 1<=len(event_id)<=128 or not 2<=len(rows)<=64):
        raise ValueError("Invalid event")
    digest=hashlib.sha256(payload).hexdigest()
    with store.connection(True) as db:
        if not db.execute("SELECT 1 FROM games WHERE game=? AND source=?",(game,source)).fetchone():
            raise PermissionError()
        before=db.execute("SELECT digest FROM events WHERE game=? AND event=?",(game,event_id)).fetchone()
        if before:
            if before[0]!=digest:
                raise ValueError("Conflicting result")
            return False
        seen = set()
        for row in rows:
            uid,points,won=row["account_id"],row["points"],row["won"]
            if (row.get("bot") or type(uid)!=int or uid in seen or type(points)!=int or abs(points)>1000000
                or type(won)!=bool or not db.execute("SELECT 1 FROM profiles WHERE uid=?",(uid,)).fetchone()):
                raise ValueError("Invalid participant")
            seen.add(uid)
            db.execute("INSERT INTO results(game,event,uid,points,won,source) VALUES(?,?,?,?,?,?)",
                       (game,event_id,uid,points,int(won),source))
        db.execute("INSERT INTO events(game,event,source,digest) VALUES(?,?,?,?)",(game,event_id,source,digest))
    return True


def boards(uid, catalog, admin=False):
    people=store.names()
    board={}
    unknown=[]
    def add(game,title,rows):
        entries=[]
        for key,points,count,wins in rows:
            if key not in people:
                if admin:
                    unknown.append(dict(game=game,legacy=key))
                continue
            entries.append(dict(nick=people[key],points=points,games=count,wins=wins))
        board[game]=dict(title=title,players=sorted(entries,key=lambda r:-r["points"]))
    from . import isolated_games
    if isolated_games.ISOLATED:
        add("cs","Counter-Strike",isolated_games.ratings("cs"))
        add("tavern","Янтарная таверна",isolated_games.ratings("tavern"))
    else:
        cs=Path(os.environ.get("ARGUS_CS_DATA_DIR",store.DATA/"cs"))/"stats.sqlite"
        tavern=Path(os.environ.get("ARGUS_TAVERN_DATA_DIR",store.DATA/"tavern"))/"leaderboard"/"leaderboard.json"
        if cs.is_file():
            with closing(sqlite3.connect(cs.resolve().as_uri()+"?mode=ro",uri=True)) as db:
                add("cs","Counter-Strike",db.execute(
                    "SELECT account,1000+sum(delta),count(*),sum(outcome=1) FROM results GROUP BY account"))
        else:
            add("cs","Counter-Strike",[])
        data=json.loads(tavern.read_text("utf-8"))["players"] if tavern.is_file() else []
        add("tavern","Янтарная таверна",((p["id"],p["rating"],p["games"],p["wins"]) for p in data))
    with store.connection() as db:
        for game,title in db.execute("SELECT game,title FROM games"):
            add(game,title,db.execute("""SELECT p.public,sum(r.points),count(*),sum(r.won)
                FROM results r JOIN profiles p ON p.uid=r.uid WHERE r.game=? GROUP BY r.uid""",(game,)))
    for g in catalog:
        board.setdefault(str(g["id"]),dict(title=g["title"],players=None))
    return dict(games=board,unresolved=unknown)
