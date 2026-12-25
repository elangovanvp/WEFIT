"""Daily limits, so a public demo link cannot burn all the credits."""
import os
import time


class Budget:
    DEFAULTS = {"voice_chars": 12000, "writes": 150, "decisions": 600, "listen_seconds": 5400}

    def __init__(self):
        self.max = {k: int(os.environ.get(f"WEFIT_MAX_{k.upper()}", v)) for k, v in self.DEFAULTS.items()}
        self.day, self.used = None, {}

    def _roll(self):
        today = time.strftime("%Y-%m-%d")
        if today != self.day:
            self.day, self.used = today, dict.fromkeys(self.max, 0)

    def left(self, kind: str) -> float:
        self._roll()
        return self.max[kind] - self.used[kind]

    def spend(self, kind: str, amount: float):
        from .sarvam import Unavailable
        if self.left(kind) < amount:
            raise Unavailable(f"daily limit reached: {kind}")
        self.used[kind] += amount
