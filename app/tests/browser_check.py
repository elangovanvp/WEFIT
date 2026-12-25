"""Runs whole workouts in a hidden Chrome window, with a pretend person and the real server.

    python tests/browser_check.py http://localhost:8321 OUT_FOLDER name="?act={}&lang=hi" ...

Prints what the screen showed, second by second. Needs Chrome and the `websockets` package.
"""
import asyncio
import base64
import json
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

import websockets

CHROME = shutil.which("chrome") or shutil.which("google-chrome") or r"C:\Program Files\Google\Chrome\Application\chrome.exe"
WATCH = """
window.LOG=[];const T0=performance.now();
new MutationObserver(()=>{const g=s=>document.querySelector(s)?.textContent||'';
 const s=[g('#set'),g('#turn'),g('#words'),g('#count'),g('#fact'),g('#heard'),g('#extra').slice(0,80)].join(' | ');
 if(s!==window.LAST&&window.wefit?.state.phase!=='breathing'){window.LAST=s;LOG.push(((performance.now()-T0)/1000).toFixed(1)+' '+s)}
}).observe(document,{subtree:true,childList:true,characterData:true});
addEventListener('error',e=>LOG.push('ERROR '+e.message));addEventListener('unhandledrejection',e=>LOG.push('REJECTED '+(e.reason?.stack||e.reason)));
"""


class Page:
    def __init__(self, ws):
        self.ws, self.n = ws, 0

    async def cmd(self, method, **params):
        self.n += 1
        await self.ws.send(json.dumps({"id": self.n, "method": method, "params": params}))
        while True:
            m = json.loads(await self.ws.recv())
            if m.get("id") == self.n:
                return m.get("result", m.get("error"))

    async def js(self, code):
        r = await self.cmd("Runtime.evaluate", expression=code, awaitPromise=True, returnByValue=True, userGesture=True)
        return r.get("result", {}).get("value", r.get("exceptionDetails"))

    async def shot(self, path):
        r = await self.cmd("Page.captureScreenshot", format="png")
        Path(path).write_bytes(base64.b64decode(r["data"]))


async def scenario(base, out, name, query, limit=170):
    flags, before = [], ""
    if "start=1" in query:  # the real microphone and motion path, fed by Chrome's fake microphone
        flags = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", f"--use-file-for-fake-audio-capture={out / 'mic.wav'}"]
        before = MOVES
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as profile:
        chrome = subprocess.Popen([CHROME, "--headless=new", "--mute-audio", "--no-first-run", "--remote-debugging-port=0", "--autoplay-policy=no-user-gesture-required",
                                   f"--user-data-dir={profile}", *flags, "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            f = Path(profile) / "DevToolsActivePort"
            for _ in range(80):
                if f.exists() and f.read_text().strip():
                    break
                await asyncio.sleep(0.25)
            await drive(f.read_text().splitlines()[0], base, out, name, query, limit, before)
        finally:
            chrome.terminate()
            chrome.wait(10)


# Steady squats, one every two seconds, sent as ordinary phone motion events.
MOVES = """
setInterval(()=>{const t=performance.now()/1000,a=0.175*Math.PI**2*Math.cos(Math.PI*t);
 dispatchEvent(new DeviceMotionEvent('devicemotion',{accelerationIncludingGravity:{x:0.2,y:9.3+a*0.95,z:3+a*0.3},interval:16}))},16);
"""


async def drive(port, base, out, name, query, limit, before):
    target = next(x for x in json.load(urllib.request.urlopen(f"http://127.0.0.1:{port}/json")) if x["type"] == "page")
    async with websockets.connect(target["webSocketDebuggerUrl"], max_size=None) as ws:
        p = Page(ws)
        await p.cmd("Page.enable")
        await p.cmd("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
        await p.cmd("Page.addScriptToEvaluateOnNewDocument", source=WATCH + before)
        await p.cmd("Page.navigate", url=f"{base}/{urllib.parse.quote(query, safe='?&=%')}")
        await asyncio.sleep(1.5)
        button = "start" if "start=1" in query else "demo"
        await p.js(f"document.querySelector('[data-go={button}]').click()")
        await p.js("document.querySelector('#no')?.click()")
        began, seen = time.time(), set()
        while time.time() - began < limit:
            await asyncio.sleep(0.4)
            state = await p.js("window.wefitSummary?'summary':(window.wefit?.state.phase||'')")
            if state and state not in seen:
                seen.add(state)
                await asyncio.sleep(0.25)
                await p.shot(out / f"{name}-{len(seen):02d}-{state}.png")
            if state == "pain":
                await asyncio.sleep(3)
                await p.js("document.querySelector('#end').click()")
            if state == "summary":
                for _ in range(40):
                    if await p.js("!!document.querySelector('#share')||!document.querySelector('#verse')"):
                        break
                    await asyncio.sleep(0.7)
                await p.shot(out / f"{name}-end.png")
                break
        log = await p.js("LOG.join('\\n')")
        summary = await p.js("JSON.stringify(window.wefitSummary||null)")
        verse = await p.js("document.querySelector('#verse')?.innerText||''")
    (out / f"{name}.txt").write_text(f"{log}\n\nSUMMARY {summary}\nVERSE {verse}\n", encoding="utf-8")
    print(f"===== {name}: {time.time() - began:.0f} s\nSUMMARY {summary}\nVERSE {verse!r}", flush=True)


async def main():
    base, out = sys.argv[1], Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    jobs = [a.split("=", 1) for a in sys.argv[3:]]
    await asyncio.gather(*(scenario(base, out, n, q) for n, q in jobs))


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    asyncio.run(main())
