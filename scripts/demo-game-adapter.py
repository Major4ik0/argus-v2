"""Two synthetic players race to take the last of seven stones. No live database."""
import hmac
import json
import secrets
import sys
import tempfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"backend"))
from app import game_profiles as store, game_ratings as ratings


def referee(moves):
    stones = 7
    for turn, move in enumerate(moves):
        if type(move) is not int or not 1 <= move <= min(2,stones):
            raise ValueError("Invalid move")
        stones -= move
    if stones:
        raise ValueError("Unfinished")
    return turn % 2 + 1


def demo():
    source = "stone-referee"
    keys = {source: secrets.token_bytes(32)}
    game = "b08e3540-e00b-4840-9140-6a1a639d65be"
    ratings.register(game,"Семь камней",source)
    for uid in (1,2):
        store.change(uid,uid,"choose",0,f"Player{uid}")
    winner = referee([2,1,2,1,1])
    event = dict(version=1,source=source,game_id=game,event_id="round-1",status="finished",
                 players=[dict(account_id=i,points=int(i==winner),won=i==winner) for i in (1,2)])
    payload = json.dumps(event).encode()
    signature = hmac.digest(keys[source],payload,"sha256").hex()
    print("first", ratings.submit_v1(payload,signature,keys))
    print("retry", ratings.submit_v1(payload,signature,keys))


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as home, patch.object(store,"DB",Path(home)/"demo.sqlite"):
        demo()

