"""Makes every saved voice clip ahead of time: python -m server.prerender hi ta

Safe to stop and run again. It only makes what is missing, one clip at a time.
"""
import asyncio
import json
import sys
import time

from . import sarvam, verses


async def example(lang: str):
    """The demo needs one real answer to "What do we beat today?". We ask Sarvam once and write down the day."""
    saved = json.loads(verses.EXAMPLES.read_text(encoding="utf-8")) if verses.EXAMPLES.exists() else {}
    if lang in saved:
        return
    said = {"hi": "आलस", "ta": "சோம்பல்"}[lang]
    try:
        lines = [x["text"] for x in await verses.own_lines(lang, said)][:4]
    except sarvam.Unavailable as e:
        return print("no example:", lang, e, flush=True)
    if lines:
        saved[lang] = {"said": said, "lines": lines, "day": time.strftime("%Y-%m-%d"), "by": "sarvam-105b"}
        verses.EXAMPLES.write_text(json.dumps(saved, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(lang, said, "->", lines, flush=True)


def write_packs():
    """The same lines as plain files, so the app also opens where our server does not run, such as GitHub Pages."""
    verses.PACKS.mkdir(exist_ok=True)
    for lang in verses.BANK:
        (verses.PACKS / f"{lang}.json").write_text(verses.plain_pack(lang), encoding="utf-8")


async def main(langs: list[str]):
    if not sarvam.KEY:
        write_packs()
        return print("No SARVAM_API_KEY, so no new voices. The packs in web/pack are written.", flush=True)
    sarvam.budget.max["voice_chars"] = 10**9
    sarvam.REST = 0  # we wait and try again ourselves
    for lang in langs:
        await example(lang)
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
                if getattr(e.__cause__, "status_code", None) in (401, 402, 403):
                    sys.exit(f"Sarvam refuses this key: {e.__cause__.status_code}. Nothing more is tried.")
                await asyncio.sleep(1 + attempt)
                if attempt == 5:
                    failed += 1
                    print("failed:", args[0], e, flush=True)
    write_packs()
    print(f"done, {failed} failed", flush=True)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    asyncio.run(main(sys.argv[1:] or ["hi"]))
