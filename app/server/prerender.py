"""Makes every saved voice clip ahead of time: python -m server.prerender hi ta

Safe to stop and run again. It only makes what is missing, one clip at a time.
"""
import asyncio
import sys

from . import sarvam, verses


async def main(langs: list[str]):
    sarvam.budget.max["voice_chars"] = 10**9
    sarvam.REST = 0  # we wait and try again ourselves
    for lang in langs:
        verses.pack(lang)
    todo = [(c, a) for c, a in verses.SPEAKABLE.items() if not (sarvam.CLIPS / f"{c}.mp3").exists()]
    print(f"{len(verses.SPEAKABLE) - len(todo)} ready, {len(todo)} to make, {sum(len(a[0]) for _, a in todo)} characters", flush=True)
    failed = 0
    for cid, args in todo:
        for attempt in range(6):
            try:
                await sarvam.clip(cid, *args)
                break
            except sarvam.Unavailable as e:
                await asyncio.sleep(1 + attempt)
                if attempt == 5:
                    failed += 1
                    print("failed:", args[0], e, flush=True)
    print(f"done, {failed} failed", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    asyncio.run(main(sys.argv[1:] or ["hi"]))
