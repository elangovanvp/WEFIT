"""Every call to Sarvam AI lives here. The API key never leaves the server."""
import asyncio
import base64
import contextlib
import json
import os
import time
import urllib.parse
from pathlib import Path

import httpx
import websockets
from sarvamai import AsyncSarvamAI
from sarvamai.core.api_error import ApiError

from .limits import Budget

ROOT = Path(__file__).resolve().parents[1]
CLIPS = ROOT / "clips"
CLIPS.mkdir(exist_ok=True)


def load_key() -> str | None:
    """Reads SARVAM_API_KEY from the environment, then app/.env, then the folder above."""
    for env in (ROOT / ".env", ROOT.parent / ".env"):
        if env.exists():
            for line in env.read_text(encoding="utf-8-sig").splitlines():
                name, sep, value = line.partition("=")
                if sep and not name.strip().startswith("#"):
                    os.environ.setdefault(name.strip(), value.strip().strip("\"'"))
    return os.environ.get("SARVAM_API_KEY", "").strip() or None  # pasted with a space at the end, every call would fail


KEY = load_key()
budget = Budget()

# One warm connection with quick retries: opening a new one is the slow part on mobile data.
_http = httpx.AsyncClient(
    transport=httpx.AsyncHTTPTransport(
        retries=3,
        # More room than limits.py allows at once, so one visitor's slow verse never blocks another's question.
        limits=httpx.Limits(max_connections=24, max_keepalive_connections=2, keepalive_expiry=120),
    ),
    timeout=httpx.Timeout(25, connect=8),
)
_client = AsyncSarvamAI(api_subscription_key=KEY, httpx_client=_http) if KEY else None


class Unavailable(Exception):
    """Sarvam could not be reached, or today's limit is used up. The app carries on without it."""


def _need_client() -> AsyncSarvamAI:
    if not _client:
        raise Unavailable("SARVAM_API_KEY is not set")
    return _client


# ---------- Bulbul: the caller's voice ----------
_making: dict[str, asyncio.Lock] = {}
_rest: dict[str, float] = {}
REST = 300  # seconds before a line that failed is tried, and paid for, again
_voices = asyncio.Semaphore(6)  # calls to Bulbul at the same moment. The other connections stay free for Prism and 105B


async def _bulbul(text: str, code: str, voice: str, pace: float) -> bytes:
    async with _voices:
        r = await _need_client().text_to_speech.convert(
            text=text, language_code=code, speaker=voice, model="bulbul:v4-flash",
            pace=pace, speech_sample_rate=24000, output_audio_codec="mp3", request_options={"max_retries": 0},
        )
    sound = base64.b64decode(r.audios[0])
    if len(sound) < 500:
        raise ValueError("no sound")
    return sound


async def _paid_voice(text: str, code: str, voice: str, pace: float) -> bytes:
    budget.spend("voice_chars", len(text))
    try:
        return await _bulbul(text, code, voice, pace)
    except ApiError:  # Sarvam refused and made nothing, so the day's budget gets it back
        budget.spend("voice_chars", -len(text))
        raise


async def say_once(text: str, code: str, voice: str, pace: float) -> bytes:
    """An MP3 that is not saved. For lines made from somebody's own words."""
    _need_client()
    try:
        return await _paid_voice(text, code, voice, pace)
    except Unavailable:
        raise
    except Exception as e:
        raise Unavailable(f"Bulbul: {type(e).__name__}") from e


async def clip(clip_id: str, text: str, code: str, voice: str, pace: float) -> Path:
    """Returns the saved MP3, making it once if needed."""
    path = CLIPS / f"{clip_id}.mp3"
    if path.exists():
        return path
    async with _making.setdefault(clip_id, asyncio.Lock()):
        if path.exists():
            return path
        _need_client()
        if time.monotonic() < _rest.get(clip_id, 0):
            raise Unavailable("Bulbul: failed a moment ago")
        part = path.with_suffix(".part")
        try:
            part.touch()  # a folder that cannot be written is found before the voice is paid for
            part.write_bytes(await _paid_voice(text, code, voice, pace))
            part.replace(path)
        except Exception as e:  # an odd answer or a full disk is no reason to crash either
            with contextlib.suppress(OSError):
                part.unlink()
            if isinstance(e, Unavailable):  # this visitor's share is used up. Somebody else may still ask for the line
                raise
            _rest[clip_id] = time.monotonic() + REST
            raise Unavailable(f"Bulbul: {type(e).__name__}") from e
        return path


# ---------- Sarvam 105B: fresh lines ----------
async def write(prompt: str, max_tokens: int = 700) -> str:
    client = _need_client()
    budget.spend("writes", 1)
    try:
        r = await client.chat.completions_v2(
            model="sarvam-105b-conversations",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=max_tokens, request_options={"max_retries": 0},
        )
        return r.choices[0].message.content or ""
    except Exception as e:
        raise Unavailable(f"Sarvam 105B: {type(e).__name__}") from e


# ---------- Prism: what did they mean? ----------
MEANINGS = {
    "stop": "Wants to stop or pause",
    "pain": "Reports pain, injury, dizziness, breathlessness or feeling unwell",
    "despair": "Says they want to die, do not want to live, or want to harm themselves. Not a joke about hard exercise",
    "tired": "Says they are tired or it is too hard, but not hurt",
    "slower": "Asks for a slower or easier pace",
    "question": "Asks a question",
    "chant": "Is repeating the chant or cheering",
    "other": "Unrelated talk, or talking to someone else",
}


async def meaning(text: str, expected: str) -> dict:
    client = _need_client()
    budget.spend("decisions", 1)
    try:
        r = await client.decisions.create(
            model="sarvam-prism",
            state={"expected_line": expected, "what_they_said": text},
            questions={"meaning": {
                "type": "choice",
                "instructions": "A person exercising was expected to repeat a chant line. What does what they said mean?",
                "criteria": MEANINGS,
            }},
            request_options={"max_retries": 0, "timeout_in_seconds": 5},  # it may be about pain: no answer is better than a late one
        )
    except Exception as e:
        raise Unavailable(f"Prism: {type(e).__name__}") from e
    a = r.answers["meaning"]
    return {"meaning": a.choice, "confidence": round(a.probabilities[a.choice], 2)}


# ---------- Saaras: the live ear ----------
# No keyterms on purpose. In our test (24 Dec 2026), hinting the expected line made Saaras report
# it for plain panting, and even for silence. Without a hint it returned nothing, as it should.
# An honest witness matters more here than perfect spelling, which guard.js forgives.


async def open_ear(code: str):
    if not KEY:
        raise Unavailable("SARVAM_API_KEY is not set")
    query = urllib.parse.urlencode({
        "language_code": code, "model": "saaras:v4", "stream_type": "fast", "mode": "transcribe",
        "endpointing": "manual", "timestamp_granularity": "word", "sample_rate": "16000",
    })
    url = f"wss://api.sarvam.ai/speech-to-text-realtime/ws?{query}"
    last: Exception | None = None
    for wait in (0, 0.5, 1.5):
        await asyncio.sleep(wait)
        ws = None
        try:
            ws = await websockets.connect(
                url, additional_headers={"api-subscription-key": KEY}, open_timeout=9, ping_interval=None,
            )
            first = json.loads(await asyncio.wait_for(ws.recv(), 8))
            if first.get("event") == "session.begin":
                return ws
            last = RuntimeError("unexpected first message")
        except Exception as e:
            last = e
        except asyncio.CancelledError:  # the visitor left while we were still connecting
            await shut(ws)
            raise
        await shut(ws)
    raise Unavailable(f"Saaras: {type(last).__name__}")


async def shut(ws):
    """Hangs up for certain, even when we are being stopped. A forgotten line would keep one of Sarvam's few live places."""
    if ws:
        try:
            await asyncio.wait_for(ws.close(), 2)
        except Exception:
            pass
        finally:
            ws.transport.abort()  # after a polite goodbye this does nothing


# ---------- Sarvam 105B and Gemma 4 on /v2/chat/completions: answers in a fixed shape ----------
async def shaped(model: str, messages: list, name: str, schema: dict, *, max_tokens: int, timeout: int, **more) -> str:
    """
    One question, one JSON answer. The caller has already paid for it in limits.py and checks every field itself,
    so a schema the service will not take is left out once instead of losing the answer. Nothing is logged here.
    """
    client = _need_client()
    ask = dict(model=model, messages=messages, max_tokens=max_tokens, temperature=0.1,
               request_options={"max_retries": 0, "timeout_in_seconds": timeout}, **more)
    try:
        try:
            r = await client.chat.completions_v2(
                response_format={"type": "json_schema", "json_schema": {"name": name, "schema": schema, "strict": True}}, **ask)
        except ApiError as e:
            if e.status_code not in (400, 422):
                raise
            r = await client.chat.completions_v2(**ask)
        return r.choices[0].message.content or ""
    except Exception as e:
        raise Unavailable(f"{model}: {type(e).__name__}") from e
