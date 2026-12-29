"""Limits, so a public link cannot burn all the credits, and one visitor cannot use up everybody's day."""
import hashlib
import ipaddress
import logging
import math
import os
import secrets
import time
from collections import Counter
from contextlib import contextmanager
from contextvars import ContextVar
from functools import cache

# Who the running work is for. main.py sets it for every request. None means nobody in particular.
visitor: ContextVar[str | None] = ContextVar("visitor", default=None)


def setting(name: str, default: str = "") -> str:
    return os.environ.get(name, "").strip() or default


class Budget:
    """
    Everything that costs money has two limits: one for all visitors together, and a share of it for any one visitor.
    The share is a third on purpose. A whole office, or many people on one mobile network, can look like one visitor.
    What a stranger could empty with a few quick requests has a smaller share, and a limit for each minute.
    """
    DEFAULTS = {
        "voice_chars": 30000, "writes": 600, "decisions": 600, "listen_seconds": 5400, "connects": 900,  # in one day
        "sockets": 20, "couplets": 8, "meanings": 12, "requests": 1500,  # at the same moment. Sarvam lists 20 live lines for "Pay as you go"
        "asks": 400, "looks": 150, "say_chars": 8000,  # in one day: coach questions, food photos, Tara's spoken characters
        "asking": 8, "uploads": 6, "saying": 6,  # at the same moment
    }

    SHARE, SMALL = 1 / 3, {"writes": 0.1, "decisions": 0.15, "voice_chars": 0.2, "sockets": 0.2,  # 60 writes are lines for about 15 workouts
                           "asks": 0.15, "looks": 0.15, "say_chars": 0.2}
    MINUTE = {"writes": 12, "decisions": 30, "asks": 10, "looks": 6, "say_chars": 1200}  # for one visitor

    def __init__(self):
        self.max = {k: int(setting(f"WEFIT_MAX_{k.upper()}", str(v))) for k, v in self.DEFAULTS.items()}
        share = setting("WEFIT_VISITOR_SHARE")
        self.each = {k: math.ceil(v * float(share or self.SMALL.get(k, self.SHARE))) for k, v in self.max.items()}
        self.minute, self.lately = None, Counter()
        self.day, self.open = None, Counter()
        self._roll()

    def _roll(self):
        today = time.strftime("%Y-%m-%d")
        if today != self.day:  # everyone starts again, and yesterday's visitors are forgotten
            self.day, self.salt = today, secrets.token_bytes(16)
            self.used, self.used_by = dict.fromkeys(self.max, 0), {}

    def left(self, kind: str) -> float:
        self._roll()
        everyone, who = self.max[kind] - self.used[kind], visitor.get()
        return everyone if who is None else min(everyone, self.each[kind] - self.used_by.get(who, {}).get(kind, 0))

    def spend(self, kind: str, amount: float):
        from .sarvam import Unavailable
        if self.left(kind) < amount:
            raise Unavailable(f"daily limit reached: {kind}")
        if (who := visitor.get()) and kind in self.MINUTE:
            if (now := int(time.monotonic() // 60)) != self.minute:
                self.minute, self.lately = now, Counter()
            if self.lately[who, kind] + amount > self.MINUTE[kind]:
                raise Unavailable(f"too fast: {kind}")
            self.lately[who, kind] += amount
        self.used[kind] += amount
        if who:  # only someone who spends gets a record, so the daily limits also limit this table
            mine = self.used_by.setdefault(who, {})
            mine[kind] = mine.get(kind, 0) + amount

    @contextmanager
    def place(self, kind: str):
        """Takes one of the few places for things that run at the same moment, and gives it back at the end."""
        from .sarvam import Unavailable
        who = visitor.get()
        if self.open[kind] >= self.max[kind] or self.open[kind, who] >= self.each[kind]:
            raise Unavailable(f"too many at once: {kind}")
        self.open.update([kind, (kind, who)])
        try:
            yield
        finally:
            self.open.subtract([kind, (kind, who)])
            self.open += Counter()  # drops everything that is back to zero

    def name(self, conn) -> str:
        """Today's name for a visitor: a salted hash of the address. It is never written down, and tomorrow it is worthless."""
        self._roll()
        return hashlib.blake2b(address(conn).encode(), key=self.salt, digest_size=12).hexdigest()


def address(conn) -> str:
    """
    Where a visitor calls from. WEFIT_PROXY says who stands in front of this server:
      (empty)           nobody. We only look at the connection, because anyone can write anything into a header.
      1, 2, ...         that many proxies. Each adds the address it saw at the END of X-Forwarded-For, so we count from the end.
      cf-connecting-ip  a header the proxy always overwrites. Cloudflare does this, and Render sits behind Cloudflare.
    """
    seen, proxy = conn.client.host if conn.client else "", setting("WEFIT_PROXY").lower()
    if proxy.isdecimal():
        hops = ",".join(conn.headers.getlist("x-forwarded-for")).split(",")
        told = hops[-int(proxy)] if 0 < int(proxy) <= len(hops) else ""
    else:
        told = conn.headers.get(proxy, "") if proxy else ""
    if not told and "x-forwarded-for" in conn.headers:
        warn()
    for text in (told, seen):
        try:
            ip = ipaddress.ip_address(text.strip())
            ip = getattr(ip, "ipv4_mapped", None) or ip
            return str(ip if ip.version == 4 else ipaddress.IPv6Network((int(ip), 64), strict=False))  # a home or phone owns a whole /64
        except ValueError:
            continue
    return seen


@cache  # so only once
def warn():
    logging.getLogger("wefit").warning("WEFIT_PROXY does not fit this host, so all visitors may count as one. See .env.example")


def is_https(conn) -> bool:
    told = conn.headers.get("x-forwarded-proto", "") if setting("WEFIT_PROXY") else ""
    return conn.scope["scheme"] == "https" or told.startswith("https")
