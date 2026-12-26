# WEFIT

**The workout you answer out loud.** WEFIT calls a line in Hindi or Tamil. You go down on the call, rise on the answer, and shout it back. A rep counts only when your voice and your body agree. No camera, no watch, no login.

> दम लगा के… **हईशा!**

[![A frame of the demo video](app/docs/demo.jpg)](app/docs/demo.mp4)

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

You need Python 3.11 or newer.

```bash
cd app
pip install -r requirements.txt
python -m server.main                # http://localhost:8080
```

Tap **Watch the demo**. It needs no key and no microphone. For a real workout with live listening, add a Sarvam key: [all steps](app/README.md#run-it).

Built for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym". Wellness guide, not medical advice.
