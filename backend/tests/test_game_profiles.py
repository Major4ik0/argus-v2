import hmac
import json
import os
import sqlite3
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from app import game_profiles as p, game_ratings as ratings, game_migration


class Profiles(unittest.TestCase):
    def setUp(self):
        self.home = Path(self.enterContext(tempfile.TemporaryDirectory()))
        self.enterContext(patch.object(p,"DB",self.home/"profiles.sqlite"))
        self.enterContext(patch.dict(os.environ,ARGUS_CS_DATA_DIR=str(self.home),ARGUS_TAVERN_DATA_DIR=str(self.home)))
        self.assertIsNone(p.identity(1))
        p.change(1,1,"choose",0,"Игрок")
        p.change(2,2,"choose",0,"Other")

    def test_snoki_roles(self):
        public = p.identity(1)[0]
        self.assertEqual(p.snoki_public(public), "player")
        self.assertEqual(p.snoki_public("unknown"), "player")
        p.set_snoki(1, 42, "vip", 1)
        self.assertEqual(p.snoki_public(public), "vip")
        self.assertEqual(p.snoki_public(p.identity(2)[0]), "player")
        self.assertNotIn("snoki", p.get(1))
        with self.assertRaises(ValueError):
            p.set_snoki(1, 42, "admin", 1)
        with self.assertRaises(ValueError):
            p.set_snoki(1, 42, "rcon", 2)
        p.set_snoki(1, 42, "admin", 2)
        self.assertEqual(p.get(1, True)["snoki"], "admin")
        p.set_snoki(1, 42, "player", 3)
        self.assertEqual(p.snoki_public(public), "player")
        self.assertEqual(p.get(1, True)["audit"][0]["actor"], 42)

    def test_permissions(self):
        self.assertEqual(p.get(1)["changes"],0)
        for name in ["Root","аdmin","<bad>","a b","a\n1","ботик"]:
            with self.assertRaises(ValueError):
                p.normalize(name)
        with self.assertRaises(PermissionError):
            p.change(1,2,"grant",1)
        with self.assertRaises(PermissionError):
            p.change(1,2,"choose",1,"Hello",root=True)
        a=p.change(1,1,"request",1,"Next","reason")
        p.change(1,7,"reject",2,request_id=a["request"]["id"],root=True)
        a=p.change(1,1,"request",3,reason="more")
        p.change(1,7,"approve",4,request_id=a["request"]["id"],root=True)
        p.change(1,7,"revoke",5,root=True)
        with self.assertRaises(ValueError):
            p.change(1,1,"choose",6,"Next")
        for rev in (6,7):
            p.change(1,7,"grant",rev,root=True)
        for name in ("ИГРОК","Other","ＯＴＨＥＲ","bad!"):
            with self.assertRaises((ValueError,sqlite3.IntegrityError)):
                p.change(1,1,"choose",8,name)
        public=p.identity(1)[0]
        self.race([(1,8,"Next"),(1,8,"OtherTwo")])
        self.assertEqual(p.identity(1)[0],public)
        a=p.get(1,True)
        self.assertEqual((a["changes"],a["grant"],a["audit"][0]["grantor"]),(1,False,7))
        self.assertEqual(len(a["audit"]),9)
        self.assertNotIn("audit",p.get(1))
        self.race([(3,0,"Name"),(4,0,"name")])

    def race(self, args):
        def choose(item):
            uid,rev,name=item
            try:
                p.change(uid,uid,"choose",rev,name)
                return True
            except (ValueError,sqlite3.IntegrityError):
                return False
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(choose,args)),1)

    def test_adapter(self):
        ratings.register("demo","Demo","referee")
        keys={"referee":os.urandom(32)}
        event=dict(version=1,game_id="demo",source="referee",event_id="a",status="finished",
                   players=[dict(account_id=i,points=2-i,won=i==1) for i in [1,2]])
        def send(**patches):
            raw=json.dumps(dict(event,**patches)).encode()
            return ratings.submit_v1(raw,hmac.digest(keys["referee"],raw,"sha256").hex(),keys)
        with self.assertRaises(PermissionError):
            ratings.submit_v1(json.dumps(event).encode(),"wrong",keys)
        with self.assertRaises(ValueError):
            send(status="aborted")
        with self.assertRaises(ValueError):
            send(players=[event["players"][0],dict(event["players"][1],bot=True)])
        with self.assertRaises(ValueError):
            send(administrative=True)
        with self.assertRaises(ValueError):
            send(players=event["players"][:1]*2)
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sum(pool.map(lambda _:send(),range(2))),1)
        with self.assertRaises(ValueError):
            send(players=list(reversed(event["players"])))
        ratings.register("demo","New","referee")
        p.change(1,7,"grant",1,root=True)
        p.change(1,1,"choose",2,"Next")
        games=ratings.boards(1,[{"id":"zip","title":"Zip"}])["games"]
        self.assertIsNone(games["zip"]["players"])
        self.assertEqual(games["demo"]["players"][0],dict(nick="Next",points=1,games=1,wins=1))

    def test_transfer(self):
        with closing(sqlite3.connect(self.home/"stats.sqlite")) as db:
            db.executescript("CREATE TABLE results(account TEXT,delta INT,outcome INT);"
                             "INSERT INTO results VALUES ('old',16,1),('unknown',-16,-1);")
        folder=self.home/"leaderboard"/"matches"
        folder.mkdir(parents=True)
        match=folder/"a.json"
        match.write_text('{"entries":[{"id":"legacy","name":"Before"}]}')
        mapping={"cs":{"old":1},"tavern":{"legacy":2}}
        backup=game_migration.migrate(mapping)
        self.assertTrue((backup/"stats.sqlite").exists())
        self.assertIn("legacy",(backup/"leaderboard/matches/a.json").read_text())
        self.assertEqual(json.loads(match.read_text())["entries"][0]["id"],p.identity(2)[0])
        again=game_migration.migrate(mapping)
        self.assertEqual(json.loads((again/"report.json").read_text())["migrated"],[])
        result=ratings.boards(1,[],True)
        self.assertEqual(result["games"]["cs"]["players"][0]["points"],1016)
        self.assertEqual(result["unresolved"],[dict(game="cs",legacy="unknown")])
        self.assertNotIn("unknown",str(ratings.boards(1,[])))
