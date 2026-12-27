# WEFIT

**The workout you answer out loud.** WEFIT calls a line in Hindi or Tamil. You go down on the call, rise on the answer, and shout it back. On a phone, a rep counts only when your voice and your body agree. No camera, no watch, no login.

> दम लगा के… **हईशा!**

[![18 seconds from the demo: two counted squats tie two knots, a shout without movement does not count, then the app guesses the breath, is wrong, says so and makes the next set smaller](app/docs/demo.gif)](app/docs/demo.mp4)

**[Watch the demo, 1:46, with sound](app/docs/demo.mp4).** An AI voice and a made-up body play the person, and it was recorded without a Sarvam key. Every count, guess and decision was made live by the app.

**[Read everything about the app](app/README.md):** how a workout goes, the science, the tests, privacy and honest limits.

## What Sarvam AI does in it

| Product | Job |
|---|---|
| **Saaras v4** | Hears what you shout, also "stop" and "it hurts" |
| **Bulbul v4 Flash** | Is the voice of the caller |
| **Sarvam 105B** | Turns your own word, like "आलस" (laziness), into today's lines |
| **Prism** | Decides what unclear words mean, and asks if it may be danger |

## Try it

You need Git and Python 3.11 or newer. It takes about two minutes.

```bash
git clone https://github.com/elangovanvp/WEFIT.git
cd WEFIT/app
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m server.main                # open http://localhost:8080, stop with Ctrl+C
```

Tap **Watch the demo**. It needs no key and no microphone. For a real workout with live listening, add a Sarvam key: [all steps](app/README.md#run-it).

Built for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym". Wellness guide, not medical advice.
