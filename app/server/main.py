"""WEFIT server: serves the app, keeps the API key private, and relays live speech to Saaras."""
import asyncio
import json
import re
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import sarvam, verses
from .syllables import count_word

WEB = Path(__file__).resolve().parents[1] / "web"
app = FastAPI(title="WEFIT", docs_url=None, redoc_url=None)


def known(lang: str) -> str:
    if lang not in verses.BANK:
        raise HTTPException(404, "Language not available yet")
    return lang


@app.get("/api/health")
async def health():
    return {"ok": True, "sarvam_key": bool(sarvam.KEY), "languages": {k: v["name"] for k, v in verses.BANK.items()}}


@app.get("/api/pack/{lang}")
async def get_pack(lang: str):
    return verses.pack(known(lang))


@app.get("/clips/{cid}.mp3")
async def get_clip(cid: str):
    if cid not in verses.SPEAKABLE:
        for lang in verses.BANK:
            verses.pack(lang)
    if cid not in verses.SPEAKABLE:
        raise HTTPException(404)
    try:
        path = await sarvam.clip(cid, *verses.SPEAKABLE[cid])
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))
    return FileResponse(path, media_type="audio/mpeg", headers={"Cache-Control": "public, max-age=604800"})


THEMES = ["the stairs and the lift arguing", "the sofa trying to keep you", "the alarm clock and the blanket",
          "the kitchen smelling of snacks", "shoes waiting at the door", "the fan, the chair and the phone being jealous",
          "yesterday's you watching today's you"]
_fresh: dict[tuple, list] = {}
_fresh_lock = asyncio.Lock()


@app.get("/api/fresh/{lang}")
async def fresh(lang: str):
    """Today's new lines, written once a day per language and shared by everyone."""
    known(lang)
    day = time.localtime().tm_yday
    async with _fresh_lock:
        if (day, lang) not in _fresh:
            try:
                _fresh[(day, lang)] = await verses.fresh_lines(lang, THEMES[day % len(THEMES)])
            except sarvam.Unavailable as e:
                raise HTTPException(503, str(e))
    return {"theme": THEMES[day % len(THEMES)], "lines": _fresh[(day, lang)]}


class Facts(BaseModel):
    move: str = "squat"
    reps: int = Field(0, ge=0, le=2000)
    day: int = Field(1, ge=1, le=5000)
    easier: bool = False
    longest: str = Field("", max_length=90)


@app.post("/api/couplet/{lang}")
async def couplet(lang: str, facts: Facts):
    known(lang)
    f = facts.model_dump()
    f["longest"] = verses.vet(f["longest"], lang, 1, 30) or ""  # the client's text never reaches the model unchecked
    try:
        return await verses.couplet(lang, f)
    except sarvam.Unavailable:
        return verses.saved_couplet(lang, facts.day)


class Said(BaseModel):
    text: str = Field(max_length=300)
    expected: str = Field("", max_length=120)


@app.post("/api/meaning")
async def meaning(said: Said):
    try:
        return await sarvam.meaning(said.text, said.expected)
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))


@app.websocket("/ws/listen")
async def listen(browser: WebSocket, lang: str = "hi"):
    """
    Browser -> server: {"t":"start","id":n}, then 16 kHz audio, then {"t":"stop"}.
    Server -> browser: {"t":"ready"}, {"t":"heard","id":n,"text":..,"words":[..]}, {"t":"offline"}.
    Audio is passed straight through and never saved here.
    """
    await browser.accept()
    if lang not in verses.BANK:
        return await browser.close(4004)
    code = verses.BANK[lang]["code"]
    ear, reader = None, None
    turns: list[dict] = []   # one per spoken turn on this Saaras connection, in order
    sent = 0                 # audio bytes sent on this connection, to turn stream time into turn time
    live = False

    async def tell(**m):
        try:
            await browser.send_text(json.dumps(m, ensure_ascii=False))
        except Exception:
            pass

    async def read(ws):
        try:
            async for raw in ws:
                m = json.loads(raw)
                if m.get("event") == "transcript.final" and m.get("utterance_idx", 0) < len(turns):
                    turn = turns[m["utterance_idx"]]
                    words = []
                    for w in m.get("words") or []:
                        t = re.sub(r"[^\w\u0900-\u0DFF]|[\u0964\u0965]", "", w["text"])
                        if t:
                            at = [None if w[k] is None else round((w[k] - turn["offset"]) * 1000) for k in ("start", "end")]
                            words.append({"text": t, "start": at[0], "end": at[1], "syl": count_word(t, lang)})
                    await tell(t="heard", id=turn["id"], text=m.get("text", ""), words=words,
                               waitMs=round((time.monotonic() - turn.get("closed", time.monotonic())) * 1000))
                elif m.get("event") == "error" and m.get("is_fatal"):
                    break
        except Exception:
            pass

    async def keep_alive():
        while True:
            await asyncio.sleep(20)
            if ear:
                try:
                    await ear.send('{"event":"ping"}')
                except Exception:
                    pass

    async def connect():
        nonlocal ear, reader, turns, sent
        if reader:
            reader.cancel()
        turns, sent = [], 0
        try:
            ear = await sarvam.open_ear(code)
            reader = asyncio.create_task(read(ear))
            await tell(t="ready")
        except sarvam.Unavailable as e:
            ear = None
            await tell(t="offline", why=str(e))

    async def reconnect_soon():
        await tell(t="offline", why="reconnecting")
        await connect()

    connecting = asyncio.create_task(connect())
    pinger = asyncio.create_task(keep_alive())
    try:
        while True:
            m = await browser.receive()
            if m["type"] == "websocket.disconnect":
                break
            ok = ear is not None and connecting.done()
            try:
                if m.get("bytes") is not None:
                    if ok and live and len(m["bytes"]) <= 16000:
                        secs = len(m["bytes"]) / 32000
                        if sarvam.budget.left("listen_seconds") < secs:  # today's limit ends the turn
                            live = False
                            turns[-1]["closed"] = time.monotonic()
                            await ear.send('{"event":"speech_end"}')
                            continue
                        sarvam.budget.spend("listen_seconds", secs)  # paid as it is sent
                        await ear.send(m["bytes"])
                        sent += len(m["bytes"])
                elif m.get("text"):
                    c = json.loads(m["text"])
                    if c.get("t") == "start" and ok and sarvam.budget.left("listen_seconds") > 0:
                        turns.append({"id": int(c["id"]), "offset": sent / 32000})
                        await ear.send('{"event":"speech_start"}')
                        live = True
                    elif c.get("t") == "stop" and live:
                        live = False
                        if ok and turns:
                            turns[-1]["closed"] = time.monotonic()
                            await ear.send('{"event":"speech_end"}')
            except (sarvam.websockets.ConnectionClosed, OSError):
                live, ear = False, None
                connecting = asyncio.create_task(reconnect_soon())
            except (ValueError, KeyError, TypeError):
                continue
            if ear is not None and connecting.done() and reader and reader.done():
                live, ear = False, None  # Saaras hung up while we were quiet
                connecting = asyncio.create_task(reconnect_soon())
    except WebSocketDisconnect:
        pass
    finally:
        for task in (connecting, pinger, reader):
            if task:
                task.cancel()
        if ear:
            try:
                await asyncio.wait_for(ear.close(), 2)
            except Exception:
                pass


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
