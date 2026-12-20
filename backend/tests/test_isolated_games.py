import asyncio
import os
import tempfile
import unittest
from unittest.mock import patch

from backend.app import isolated_games as games


@unittest.skipUnless(os.name == "posix", "requires Unix sockets")
class GameChannelTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        directory = self.enterContext(tempfile.TemporaryDirectory())
        self.path = os.path.join(directory, "control")
        self.enterContext(patch.object(games, "endpoint", return_value=self.path))

    async def test_disconnect_and_cancelled_wait(self):
        ended = asyncio.Event()
        async def service(reader, writer):
            self.assertEqual(await reader.readline(), b"a" * 64 + b" 30\n")
            writer.write(b"ok\n")
            await writer.drain()
            await reader.read()
            writer.close()
            ended.set()

        async with await asyncio.start_unix_server(service, self.path):
            child = await games.Lease.start("tavern", "a" * 64, 30)
            with self.assertRaises(TimeoutError):
                await asyncio.wait_for(child.wait(), .02)
            self.assertIsNone(child.returncode)
            child.terminate()
            await asyncio.wait_for(child.wait(), 1)
            await asyncio.wait_for(ended.wait(), 1)

    async def test_select_only_expected_ratings(self):
        async def serve(reader, writer):
            self.assertEqual(await reader.readline(), b"ratings\n")
            writer.write(b'[["player",1030,1,1],["bad","1",1,1],[1,1,2,3],["missing"]]')
            await writer.drain()
            writer.close()

        async with await asyncio.start_unix_server(serve, self.path):
            rows = await asyncio.to_thread(games.ratings, "tavern")
            self.assertEqual(rows, [["player", 1030, 1, 1]])

    async def test_missing_service(self):
        with self.assertRaises(OSError):
            await games.Lease.start("cs", "a" * 64)
        self.assertEqual(games.ratings("cs"), [])
        self.assertEqual(games.process_stats("cs"), [])
