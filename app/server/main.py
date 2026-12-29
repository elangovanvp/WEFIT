"""WEFIT server: serves the app, keeps the API key private, and relays live speech to Saaras."""
import asyncio
import contextlib
import hashlib
import json
import logging
import mimetypes
import re
import time
import traceback
from pathlib import Path
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException, Request, WebSocket
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from starlette.datastructures import MutableHeaders
from starlette.requests import HTTPConnection
from starlette.websockets import WebSocketClose

from . import assist, sarvam, verses
from .limits import is_https, setting, visitor
from .syllables import count_word

WEB = Path(__file__).resolve().parents[1] / "web"
app = FastAPI(title="WEFIT", openapi_url=None)
mimetypes.add_type("font/woff2", ".woff2")  # small servers do not know this one
mimetypes.add_type("image/webp", ".webp")


# ---------- The front door: everything in and out passes here ----------
MAX_BODY = 4096  # bytes. The app never sends more than about 1,500
# The one exception is a photo of a meal, and only from our own page. Few arrive at once, and none may drip in for long.
BIG_BODY = {"/api/food/photo": 900_000}
BIG_TIME = 30  # seconds for the whole body
# The page may use its own files and its own live line, and nothing from outside. Inline style attributes set colours and sizes.
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; style-src-elem 'self'; font-src 'self'; "
       "img-src 'self' blob: data:; media-src 'self' blob:; worker-src 'self'; manifest-src 'self'; connect-src 'self'{line}; "
       "base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
# The app hears and feels, and never sees. Keeping the screen on, sharing and copying are not named: they work on our own pages anyway.
OFF = ("camera geolocation display-capture magnetometer payment usb serial hid midi gamepad clipboard-read local-fonts idle-detection "
       "encrypted-media picture-in-picture publickey-credentials-get xr-spatial-tracking sync-xhr fullscreen")
PERMISSIONS = "microphone=(self), accelerometer=(self), gyroscope=(self), " + ", ".join(f"{x}=()" for x in OFF.split())


def host_of(conn: HTTPConnection) -> str:
    """The name the visitor used for us, or nothing if it has any letter that could break out of a header or a page."""
    host = conn.headers.get("host", "")
    return host if re.fullmatch(r"[A-Za-z0-9.:\[\]-]+", host) else ""


def headers_for(conn: HTTPConnection, status: int) -> dict:
    path, host = conn.scope["path"], host_of(conn)
    # Older Safari does not count our own live line as 'self', so it is named in full.
    line = f" ws://{host} wss://{host}" if host else ""
    if status < 400 and path.startswith(("/clips/", "/fonts/")):
        cache = "public, max-age=2592000"  # 30 days. After that the phone asks if it changed
    elif status >= 400 or path.startswith("/api/") or path == "/sw.js":
        cache = "no-store"
    else:
        cache = "no-cache"  # may be kept, but the phone always asks first, so a new version arrives at once
    return {
        "Cache-Control": cache, "Content-Security-Policy": CSP.format(line=line), "Permissions-Policy": PERMISSIONS,
        "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
        **({"Strict-Transport-Security": "max-age=31536000"} if is_https(conn) else {}),
    }


class Front:
    """
    Puts our headers on every answer, refuses long bodies, and keeps private words out of error pages and logs.
    It also knows the visitor, and lets one visitor hold only a third of everything that runs at the same moment.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "lifespan":
            return await self.app(scope, receive, send)
        conn, web, size, started = HTTPConnection(scope), scope["type"] == "http", 0, False
        visitor.set(sarvam.budget.name(conn))
        big = BIG_BODY.get(scope["path"]) if web and scope["method"] == "POST" and ours(conn) else None
        limit, began = big or MAX_BODY, time.monotonic()

        async def take():
            nonlocal size
            m = await (asyncio.wait_for(receive(), 20) if web else receive())  # a body that drips in is given up
            size += len(m.get("body") or b"")
            if size > limit:
                raise HTTPException(413, "Too long")
            if big and m.get("more_body") and time.monotonic() - began > BIG_TIME:
                raise HTTPException(408, "Too slow")
            return m

        async def give(m):
            nonlocal started
            started = True
            if m["type"] == "http.response.start":
                MutableHeaders(scope=m).update(headers_for(conn, m["status"]))
            await send(m)

        try:
            with sarvam.budget.place("requests"), sarvam.budget.place("uploads") if big else contextlib.nullcontext():
                return await self.app(scope, take, give)
        except sarvam.Unavailable:
            code, why = 503, "Too many at once"
        except Exception as e:
            code, why = 500, "Something went wrong here"
            at = traceback.extract_tb(e.__traceback__)[-1]  # we log where it broke, never what was said
            logging.getLogger("wefit").error("%s in %s, line %s", type(e).__name__, Path(at.filename).name, at.lineno)
        if not started:
            await (JSONResponse({"detail": why}, code) if web else WebSocketClose())(scope, receive, give)


app.add_middleware(GZipMiddleware, minimum_size=500, compresslevel=6)
app.add_middleware(Front)  # the last one added is the outermost


@app.exception_handler(RequestValidationError)
async def not_valid(request, error):
    return JSONResponse({"detail": "Not valid"}, 422)  # FastAPI's own answer repeats what was sent


# ---------- What the app asks for ----------
def known(lang: str) -> str:
    if lang not in verses.BANK:
        raise HTTPException(404, "Language not available yet")
    return lang


def ours(conn: HTTPConnection) -> bool:
    """Check browser provenance on requests that can spend credits or consume a private clip."""
    origin, host = conn.headers.get("origin"), host_of(conn)
    if origin is not None:
        return origin in (f"https://{host}", f"http://{host}", *setting("WEFIT_ORIGINS").replace(",", " ").split())
    # Browsers usually omit Origin for same-origin GETs. A WebSocket must still have Origin.
    site = conn.headers.get("sec-fetch-site")
    if site is not None:
        return conn.scope["type"] == "http" and site == "same-origin"
    return setting("WEFIT_ALLOW_NO_ORIGIN") == "1"


async def only_app(request: Request):
    if not ours(request):
        raise HTTPException(403, "Open WEFIT to use this feature")


APP_ONLY = [Depends(only_app)]


@app.get("/api/health")
async def health():
    """For the host's health check. "live" says if Saaras can listen now: there is a key, and time left today."""
    live = bool(sarvam.KEY) and sarvam.budget.left("listen_seconds") > 0
    return {"ok": True, "live": live, "languages": {k: v["name"] for k, v in verses.BANK.items()}}


@app.get("/api/pack/{lang}")
async def get_pack(lang: str):
    return verses.pack(known(lang))


saved_clips = StaticFiles(directory=sarvam.CLIPS)


@app.get("/clips/{cid}.mp3")
async def get_clip(cid: str, request: Request):
    if cid not in verses.SPEAKABLE:
        for lang in verses.BANK:
            verses.pack(lang)
    if cid not in verses.SPEAKABLE:
        raise HTTPException(404)
    if not (sarvam.CLIPS / f"{cid}.mp3").is_file():
        await only_app(request)  # playing a public recording is free, creating a missing one is not
    try:
        await sarvam.clip(cid, *verses.SPEAKABLE[cid])
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))
    return await saved_clips.get_response(f"{cid}.mp3", request.scope)  # knows how to say "you already have it"


THEMES = ["the stairs and the lift arguing", "the sofa trying to keep you", "the alarm clock and the blanket",
          "the kitchen smelling of snacks", "shoes waiting at the door", "the fan, the chair and the phone being jealous",
          "yesterday's you watching today's you"]
_fresh: dict[str, tuple[tuple[int, int], list]] = {}
_fresh_wait: dict[str, float] = {}


@app.get("/api/fresh/{lang}", dependencies=APP_ONLY)
async def fresh(lang: str):
    """Today's new lines, written once a day per language and shared by everyone."""
    known(lang)
    visitor.set(None)  # they are for everyone, so nobody pays alone
    now = time.localtime()
    day, theme = (now.tm_year, now.tm_yday), THEMES[now.tm_yday % len(THEMES)]
    saved_day, saved = _fresh.get(lang, (None, None))
    lines = saved if saved_day == day else None
    # Keep successful lines for the day. Empty or rejected model output gets a retry after the cooldown.
    if not lines and time.monotonic() >= _fresh_wait.get(lang, 0):
        _fresh_wait[lang] = time.monotonic() + 600  # we ask once, and after a failure not again for ten minutes
        try:
            lines = await verses.fresh_lines(lang, theme)
            _fresh[lang] = (day, lines)
        except sarvam.Unavailable as e:
            raise HTTPException(503, str(e))
    if lines is None:
        raise HTTPException(503, "No new lines yet")
    return {"theme": theme, "lines": lines}


class Facts(BaseModel):
    move: str = "squat"
    day: int = Field(1, ge=1, le=5000)
    easier: bool = False
    longest: str = Field("", max_length=90)
    topic: str = Field("", max_length=80)


@app.post("/api/couplet/{lang}", dependencies=APP_ONLY)
async def couplet(lang: str, facts: Facts):
    known(lang)
    f = facts.model_dump()
    f["longest"] = verses.vet(f["longest"], lang, 1, 30) or ""  # the client's text never reaches the model unchecked
    f["topic"] = verses.topic(f["topic"], lang) or ""
    try:
        with sarvam.budget.place("couplets"):
            return await verses.couplet(lang, f)
    except sarvam.Unavailable:
        return verses.saved_couplet(lang, facts.day)


class Topic(BaseModel):
    text: str = Field(max_length=80)


@app.post("/api/own/{lang}", dependencies=APP_ONLY)
async def own(lang: str, said: Topic):
    """Lines about what this person wants to beat today. An empty list means: use the songbook."""
    about = verses.topic(said.text, known(lang))
    try:
        with sarvam.budget.place("couplets"):
            return {"lines": await verses.own_lines(lang, about) if about else []}
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))


@app.get("/api/own-clip/{cid}", dependencies=APP_ONLY)
async def own_clip(cid: str):
    said = verses.take_own(cid)  # handed out once, and then it is gone
    if not said:
        raise HTTPException(404)
    try:
        return Response(await sarvam.say_once(*said), media_type="audio/mpeg", headers={"Cache-Control": "no-store"})
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))


class Said(BaseModel):
    text: str = Field(max_length=300)
    expected: str = Field("", max_length=120)


@app.post("/api/meaning", dependencies=APP_ONLY)
async def meaning(said: Said):
    try:
        with sarvam.budget.place("meanings"):
            return await sarvam.meaning(said.text, said.expected)
    except sarvam.Unavailable as e:
        raise HTTPException(503, str(e))


# ---------- The live line: browser <-> us <-> Saaras ----------
IDLE = 300  # seconds. A line nobody speaks on is closed, because Sarvam gives us only a few
JUNK = 500  # useless messages in a row, and we hang up too. Sound that comes after the day's limit is never that much
EARS = {"en": "en-IN"}  # heard for the coach screen only: there are no English verses
USED_UP = "daily limit reached: listen_seconds"  # ear.js looks for "daily limit", and then knocks again only after ten minutes


class Order(BaseModel):
    """The only text a browser may send on the live line."""
    t: Literal["start", "stop"]
    id: int = Field(0, ge=0, le=2**31)


async def tell(browser: WebSocket, bye: int = 0, **m):
    """Says something to the browser, and with "bye" also hangs up. It may be gone already, and that is fine."""
    try:
        await browser.send_text(json.dumps(m, ensure_ascii=False))
        if bye:
            await browser.close(bye)
    except Exception:
        pass


@app.websocket("/ws/listen")
async def listen(browser: WebSocket, lang: str = "hi"):
    """
    Browser -> server: {"t":"start","id":n}, then 16 kHz audio, then {"t":"stop"}.
    Server -> browser: {"t":"ready"}, {"t":"heard","id":n,"text":..,"words":[..]}, {"t":"offline"}.
    Audio is passed straight through and never saved here.
    When we cannot listen we say "offline" and hang up. The app carries on alone, and knocks again a few times.
    """
    if ours(browser) and (lang in verses.BANK or lang in EARS) and sarvam.budget.left("connects") >= 1:
        try:
            with sarvam.budget.place("sockets"):
                await browser.accept()
                return await relay(browser, lang)
        except sarvam.Unavailable:
            pass
    await browser.close()  # refused before the line is open: a plain 403, which the app also takes as "offline"


async def relay(browser: WebSocket, lang: str):
    ear, reader = None, None
    turns: list[dict] = []   # one per spoken turn on this Saaras connection, in order
    sent = 0                 # audio bytes sent on this connection, to turn stream time into turn time
    live = False
    useful = time.monotonic()  # when the browser last sent something we could use
    alive, drops = 0.0, 0    # when Saaras last said anything, and how often it hung up since its last answer

    def lost():
        """Saaras is gone. Only one task may call it again."""
        nonlocal live, connecting
        live = False
        if connecting.done():
            connecting = asyncio.create_task(reconnect_soon())

    async def read(ws):
        nonlocal alive, drops
        try:
            async for raw in ws:
                m, alive = json.loads(raw), time.monotonic()
                if m.get("event") == "transcript.final" and m.get("utterance_idx", 0) < len(turns):
                    turn, drops = turns[m["utterance_idx"]], 0
                    words = []
                    for w in m.get("words") or []:
                        t = re.sub(r"[^\w\u0900-\u0DFF]|[\u0964\u0965]", "", w["text"])
                        if t:
                            at = [None if w[k] is None else round((w[k] - turn["offset"]) * 1000) for k in ("start", "end")]
                            words.append({"text": t, "start": at[0], "end": at[1], "syl": count_word(t, lang) if lang in verses.BANK else 0})
                    await tell(browser, t="heard", id=turn["id"], text=m.get("text", ""), words=words,
                               waitMs=round((time.monotonic() - turn.get("closed", time.monotonic())) * 1000))
                elif m.get("event") == "error" and m.get("is_fatal"):
                    break
        except Exception:
            pass
        if ws is ear:  # it hung up, also when nobody is speaking: the app must know at once
            lost()

    async def keep_alive():
        while True:
            await asyncio.sleep(20)
            if ear and time.monotonic() - alive > 50:  # two pings without a pong: the line is dead
                ear.transport.abort()
            elif ear:
                try:
                    await ear.send('{"event":"ping"}')
                except Exception:
                    pass

    async def connect():
        nonlocal ear, reader, turns, sent, alive
        if reader:
            reader.cancel()
        old, ear, reader, turns, sent = ear, None, None, [], 0
        await sarvam.shut(old)
        try:
            sarvam.budget.spend("connects", 1)
            if sarvam.budget.left("listen_seconds") < 1:
                raise sarvam.Unavailable(USED_UP)
            ear = await sarvam.open_ear(EARS.get(lang) or verses.BANK[lang]["code"])
        except sarvam.Unavailable as e:
            return await tell(browser, 1013, t="offline", why=str(e))
        alive = time.monotonic()
        reader = asyncio.create_task(read(ear))
        await tell(browser, t="ready")

    async def reconnect_soon():
        nonlocal drops
        await tell(browser, t="offline", why="reconnecting")
        await asyncio.sleep(min(60, 2 ** drops - 1))  # at once, then after 1, 3, 7, 15 ... seconds: every call counts against the day
        drops += 1
        await connect()

    async def end_turn():
        nonlocal live
        live = False
        turns[-1]["closed"] = time.monotonic()
        await ear.send('{"event":"speech_end"}')

    connecting = asyncio.create_task(connect())
    pinger = asyncio.create_task(keep_alive())
    try:
        while True:
            try:
                m = await asyncio.wait_for(browser.receive(), useful + IDLE - time.monotonic())
            except TimeoutError:
                return await tell(browser, 1000, t="offline", why="quiet for too long")
            if m["type"] == "websocket.disconnect":
                return
            ok = ear is not None and connecting.done()
            sound, text, good, fine = m.get("bytes"), m.get("text") or "", False, False  # good: sound we could use. fine: an order we understood
            try:
                if sound and ok and live and 320 <= len(sound) <= 16000 and len(sound) % 2 == 0:
                    good = True
                    secs = len(sound) / 32000
                    if sarvam.budget.left("listen_seconds") < secs:  # today's limit ends the turn
                        await end_turn()
                    else:
                        sarvam.budget.spend("listen_seconds", secs)  # paid as it is sent
                        await asyncio.wait_for(ear.send(sound), 5)  # a full pipe for 5 s: TimeoutError is an OSError, so we reconnect
                        sent += len(sound)
                elif 0 < len(text) <= 200:
                    order = Order.model_validate_json(text)
                    if order.t == "start" and ok:
                        fine = True
                        if live:  # the last "stop" got lost
                            await end_turn()
                        if sarvam.budget.left("listen_seconds") < 1:
                            return await tell(browser, 1013, t="offline", why=USED_UP)
                        if len(turns) >= 500:
                            return await tell(browser, 1013, t="offline", why="too many turns on one line")
                        turns.append({"id": order.id, "offset": sent / 32000})
                        await ear.send('{"event":"speech_start"}')
                        live = True
                    elif order.t == "stop" and live:
                        fine = True
                        await end_turn()
            except (sarvam.websockets.ConnectionClosed, OSError):
                lost()
            except ValueError:  # not something the app sends
                pass
            if good:  # a scrap of sound buys a little time, half a second buys all of it
                useful = min(time.monotonic(), useful + 2 * IDLE * secs)
            elif not fine:  # orders alone keep no line open. Nonsense is read slowly, so a flood of it cannot hold up the other visitors
                useful -= IDLE / JUNK
                await asyncio.sleep(0.02)
            if connecting.done() and reader and reader.done():  # Saaras hung up while we were quiet
                lost()
    finally:
        tasks = [t for t in (connecting, pinger, reader) if t]
        for t in tasks:
            t.cancel()
        try:
            await sarvam.shut(ear)
        finally:
            await asyncio.gather(*tasks, return_exceptions=True)


# ---------- Tara: the coach, the food photo and her voice (assist.py) ----------
app.include_router(assist.router, dependencies=APP_ONLY)


# ---------- The app itself ----------
@app.api_route("/", methods=["GET", "HEAD"])
@app.api_route("/index.html", methods=["GET", "HEAD"])
async def home(request: Request):
    """The first page. WhatsApp and Facebook show its picture only with a full address, so we write ours into it."""
    page, host = (WEB / "index.html").read_text(encoding="utf-8"), host_of(request)
    if host:
        site = f"{'https' if is_https(request) else 'http'}://{host}/"
        page = re.sub(r'(property="og:(?:image|url)" content=")(?!https?:)/?', rf"\g<1>{site}", page)
        if "og:url" not in page:
            page = page.replace("</head>", f'<meta property="og:url" content="{site}">\n</head>', 1)
    etag = f'"{hashlib.blake2b(page.encode(), digest_size=16).hexdigest()}"'
    if etag in request.headers.get("if-none-match", ""):
        return Response(status_code=304, headers={"ETag": etag})
    return HTMLResponse(page, headers={"ETag": etag})


app.mount("/", StaticFiles(directory=WEB, html=True), name="web")


if __name__ == "__main__":  # python -m server.main: the way to start it on a public address
    import uvicorn

    def no_stack_trace(record):
        record.exc_info = None
        return True

    logging.getLogger("uvicorn.error").addFilter(no_stack_trace)
    port = int(setting("PORT", "8080"))
    print(f"WEFIT is on port {port}. Sarvam key: {'found' if sarvam.KEY else 'missing, so Saaras is offline'}.", flush=True)
    uvicorn.run(
        app, host="0.0.0.0", port=port, server_header=False,
        access_log=False, log_level="warning",  # both logs would hold every visitor's address
        proxy_headers=False,  # limits.py reads them, and only when WEFIT_PROXY is set
        http="h11", ws_max_size=65536, limit_concurrency=2000,  # h11 refuses endless headers, httptools does not
        timeout_keep_alive=125, timeout_graceful_shutdown=10,  # Render keeps a line open for two minutes
    )
