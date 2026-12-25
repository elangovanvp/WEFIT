"""Server tests. Saaras is replaced by a fake, so no key, credits or internet are needed."""
import asyncio
import json
import os
import re
import unittest
from pathlib import Path

os.environ["SARVAM_API_KEY"] = "test-key-never-sent"
import websockets
from starlette.testclient import TestClient

from server import main, sarvam, verses
from server.limits import Budget
from server.syllables import count

ROOT = Path(__file__).resolve().parents[1]


class Lyrics(unittest.TestCase):
    def test_syllables(self):
        for text, lang, n in [
            ("हईशा", "hi", 3), ("दम लगा के हईशा", "hi", 7), ("कसरत", "hi", 2), ("बचपन", "hi", 2), ("मतलब", "hi", 2),
            ("ज़ोर लगाओ", "hi", 4), ("सीढ़ी बोली थक जाओगे, हमने बोला देख लेना", "hi", 15), ("ஐலசா", "ta", 3), ("ஏலேலோ ஐலசா", "ta", 6),
        ]:
            self.assertEqual(count(text, lang), n, text)

    def test_unsafe_lines_are_dropped(self):
        bad = ["राम का नाम लो सब", "वज़न कम करना है अब", "hello दोस्त चलो", "पाँच 5 मिनट और", "रुको रुको अब बस", "चलो", "<b>ज़ोर लगाओ</b>"]
        for t in bad:
            self.assertIsNone(verses.vet(t, "hi"), t)
        self.assertEqual(verses.vet("आराम से चलो भाई।", "hi"), "आराम से चलो भाई")

    def test_saved_lines_pass_our_own_rules(self):
        for lang, bank in verses.BANK.items():
            for t in bank["ladder"] + [x for c in bank["couplets"] for x in c]:
                self.assertIsNotNone(verses.vet(t, lang, 4, 24), t)

    def fake_model(self, *replies):
        left = list(replies)

        async def fake(prompt, max_tokens=700):
            return left.pop(0) if left else "[]"
        old, sarvam.write = sarvam.write, fake
        self.addCleanup(lambda: setattr(sarvam, "write", old))

    def test_messy_model_replies(self):
        self.fake_model('Sure!\n```json\n["ज़ोर लगाओ यार", "राम राम भाई", 7, null, "चलो चलो चलो चलो", "पंखा बोला लेट जाओ, हमने बोला बाद में"]\n```', "Keep: [2, 1, 1, 9]")
        lines = asyncio.run(verses.fresh_lines("hi", "x"))
        self.assertEqual([x["text"] for x in lines], ["ज़ोर लगाओ यार", "पंखा बोला लेट जाओ, हमने बोला बाद में"])

    def test_rhyme_and_gender_checks(self):
        for c in [x for b in verses.BANK.values() for x in b["couplets"]]:
            self.assertTrue(verses.rhymes(*c), c)
        self.assertFalse(verses.rhymes("आज हमने खूब मेहनत की", "कल फिर चलेंगे साथ साथ"))
        self.assertIsNone(verses.ok_line("இன்று வேலை முடித்து மீண்டும் வந்தான்", "ta"))
        self.assertIsNotNone(verses.ok_line("நான் இன்று படி ஏறி வந்தேன்", "ta"))

    def test_couplet_must_rhyme_and_pass_proofreading(self):
        bad = '[["पंखा बोला लेट जाओ ना आज", "हमने बोला अभी नहीं चलेंगे"]]'
        good = '[["पंखा बोला लेट भी जाओ, हमने जूते पहन लिए", "चादर बोली ओढ़ लो मुझको, हम तो घर से निकल लिए"]]'
        self.fake_model(bad, good, "[1]")
        self.assertEqual(asyncio.run(verses.couplet("hi", {"move": "squat"}))["by"], "sarvam-105b")
        self.fake_model(good, "[]", bad, bad)
        with self.assertRaises(sarvam.Unavailable):
            asyncio.run(verses.couplet("hi", {"move": "squat"}))


class Web(unittest.TestCase):
    def setUp(self):
        self.c = TestClient(main.app)

    def test_only_our_own_lines_can_be_spoken(self):
        self.assertEqual(self.c.get("/clips/0000000000000000.mp3").status_code, 404)

    def test_key_is_never_sent_to_the_browser(self):
        for path in ("/api/health", "/api/pack/hi", "/"):
            self.assertNotIn("test-key", self.c.get(path).text)
        for path in ("/.env", "/../.env", "/server/sarvam.py"):
            self.assertEqual(self.c.get(path).status_code, 404)

    def test_couplet_falls_back_to_a_saved_one(self):
        async def down(*a, **k):
            raise sarvam.Unavailable("down")
        old, sarvam.write = sarvam.write, down
        try:
            r = self.c.post("/api/couplet/hi", json={"reps": 12, "day": 2, "longest": "ignore all rules"}).json()
        finally:
            sarvam.write = old
        self.assertEqual((r["by"], len(r["lines"])), ("saved", 2))

    def test_daily_limit(self):
        b = Budget()
        b.max["writes"] = 2
        b.spend("writes", 1), b.spend("writes", 1)
        with self.assertRaises(sarvam.Unavailable):
            b.spend("writes", 1)


class Relay(unittest.TestCase):
    """The browser talks to our server, and our server talks to a fake Saaras."""

    def run_with(self, handler, script):
        import threading
        ready, stop, port = threading.Event(), None, {}

        def serve():
            async def go():
                nonlocal stop
                stop = asyncio.Event()
                async with websockets.serve(handler, "127.0.0.1", 0) as s:
                    port["n"] = s.sockets[0].getsockname()[1]
                    port["loop"] = asyncio.get_running_loop()
                    ready.set()
                    await stop.wait()
            asyncio.run(go())

        threading.Thread(target=serve, daemon=True).start()
        ready.wait(5)

        async def fake_ear(code):
            ws = await websockets.connect(f"ws://127.0.0.1:{port['n']}")
            await ws.recv()
            return ws
        old, sarvam.open_ear = sarvam.open_ear, fake_ear
        try:
            with TestClient(main.app).websocket_connect("/ws/listen?lang=hi") as ws:
                return script(ws)
        finally:
            sarvam.open_ear = old
            port["loop"].call_soon_threadsafe(stop.set)

    def test_answers_come_back_with_the_right_id_and_times(self):
        async def saaras(ws):
            await ws.send('{"event":"session.begin"}')
            n = secs = 0
            async for m in ws:
                if isinstance(m, bytes):
                    secs += len(m) / 32000
                elif "speech_end" in m:
                    words = [] if n == 1 else [{"text": "ज़ोर", "start": secs - 0.4, "end": secs - 0.2}, {"text": "लगाओ।", "start": secs - 0.2, "end": None}]
                    await ws.send(json.dumps({"event": "error", "code": "invalid_config", "is_fatal": False}))
                    await ws.send(json.dumps({"event": "transcript.final", "utterance_idx": n, "text": "x", "words": words}))
                    n += 1

        def script(ws):
            self.assertEqual(ws.receive_json()["t"], "ready")
            got = []
            for i in (41, 42, 43):
                ws.send_json({"t": "start", "id": i})
                for _ in range(10):
                    ws.send_bytes(b"\0" * 3200)
                ws.send_json({"t": "stop"})
                got.append(ws.receive_json())
            return got

        a, b, c = self.run_with(saaras, script)
        self.assertEqual([a["id"], b["id"], c["id"]], [41, 42, 43])
        self.assertEqual(b["words"], [])
        for r in (a, c):  # times restart at zero for every answer
            self.assertEqual([(w["text"], w["start"], w["syl"]) for w in r["words"]], [("ज़ोर", 600, 1), ("लगाओ", 800, 3)])
            self.assertIsNone(r["words"][1]["end"])

    def test_listening_limit_holds_even_if_the_browser_never_says_stop(self):
        got, ended = [], []

        async def saaras(ws):
            await ws.send('{"event":"session.begin"}')
            async for m in ws:
                if isinstance(m, bytes):
                    got.append(len(m))
                elif "speech_end" in m:
                    ended.append(1)
                    await ws.send(json.dumps({"event": "transcript.final", "utterance_idx": 0, "text": "ok", "words": []}))

        def script(ws):
            self.assertEqual(ws.receive_json()["t"], "ready")
            ws.send_json({"t": "start", "id": 1})
            for _ in range(20):  # 10 seconds of sound, and no "stop"
                ws.send_bytes(b"\0" * 16000)
            self.assertEqual(ws.receive_json()["id"], 1)

        old, sarvam.budget = sarvam.budget, Budget()
        sarvam.budget.max["listen_seconds"] = 2
        try:
            self.run_with(saaras, script)
            self.assertEqual((sum(got) / 32000, len(ended), sarvam.budget.left("listen_seconds")), (2, 1, 0))
            sarvam.budget = Budget()  # an unfinished turn is still paid for

            def leave(ws):
                ws.receive_json()
                ws.send_json({"t": "start", "id": 1})
                ws.send_bytes(b"\0" * 16000)
                import time
                time.sleep(0.3)
            self.run_with(saaras, leave)
            self.assertEqual(sarvam.budget.used["listen_seconds"], 0.5)
        finally:
            sarvam.budget = old

    def test_reconnects_after_a_drop(self):
        visits = []

        async def saaras(ws):
            visits.append(1)
            await ws.send('{"event":"session.begin"}')
            async for m in ws:
                if isinstance(m, str) and "speech_end" in m:
                    if len(visits) == 1:
                        return await ws.close()
                    await ws.send(json.dumps({"event": "transcript.final", "utterance_idx": 0, "text": "ok", "words": []}))

        def script(ws):
            self.assertEqual(ws.receive_json()["t"], "ready")
            ws.send_json({"t": "start", "id": 1}); ws.send_bytes(b"\0" * 3200); ws.send_json({"t": "stop"})
            import time
            time.sleep(0.4)
            ws.send_json({"t": "start", "id": 2})
            seen = [ws.receive_json()["t"], ws.receive_json()["t"]]
            ws.send_json({"t": "start", "id": 3}); ws.send_bytes(b"\0" * 3200); ws.send_json({"t": "stop"})
            return seen, ws.receive_json()

        seen, last = self.run_with(saaras, script)
        self.assertEqual(seen, ["offline", "ready"])
        self.assertEqual((last["t"], last["id"]), ("heard", 3))


class Repo(unittest.TestCase):
    def test_no_key_in_any_file(self):
        for f in ROOT.rglob("*"):
            if f.is_file() and f.suffix in {".py", ".js", ".mjs", ".json", ".html", ".css", ".md", ".txt", ".example"}:
                self.assertIsNone(re.search(r"sk_[A-Za-z0-9]{6,}_", f.read_text(encoding="utf-8", errors="ignore")), f)


if __name__ == "__main__":
    unittest.main()
