# WEFIT

**The workout you answer out loud.** WEFIT calls in Hindi or Tamil. You go down on the call and rise on the answer. When the phone can sense both, your voice and the rise have to land together to tie a knot. No camera, watch or account required.

> दम लगा के… **हईशा!**

[![18 seconds from the demo: two counted squats tie two knots, a shout without movement does not count, then the app guesses the breath, is wrong, says so and makes the next set smaller](app/docs/demo.gif)](app/docs/demo.mp4)

**[Watch the 1:46 demo with sound](app/docs/demo.mp4)** · [See the live Sarvam test](app/docs/SARVAM.md#the-live-test) · [Check the results and limits](app/docs/VALIDATION.md)

At **0:20**, a shout without a rise earns no knot. At **0:50**, WEFIT expected 51–84% of the person's rested chant. It got 49%. The next set drops from **seven to five**. At **1:00**, the app shows which rule changed the plan and what would have changed its mind.

The video uses a synthetic voice, motion and workout history. The app makes the decisions as it runs. The recording used no live API key. The [separate speech test](app/docs/live.png) used live services and computer-generated speech.

## What Sarvam AI does in it

| Product | Job |
|---|---|
| **Saaras v4** | Streams speech to text for answers, timing and commands such as “stop” |
| **Bulbul v4 Flash** | Voices the caller. The demo includes saved audio |
| **Sarvam 105B Conversations** | Turns a word like “आलस” (laziness) into new lines and writes a closing verse |
| **Prism** | Helps classify unclear words. Local code decides when to pause or ask for confirmation |

## Try it

You need Git and Python 3.11 or newer. It starts without a Sarvam key.

**macOS or Linux**

```bash
git clone https://github.com/elangovanvp/WEFIT.git
cd WEFIT/app
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m server.main
```

**Windows PowerShell**

```powershell
git clone https://github.com/elangovanvp/WEFIT.git
Set-Location WEFIT\app
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m server.main
```

Open [Hindi](http://localhost:8080/?lang=hi&ui=en) or [Tamil](http://localhost:8080/?lang=ta&ui=en) with English controls. Tap **Watch the demo**. It runs in about two minutes without a microphone. Use Ctrl+C to stop the server.

## Before a real workout

Without motion input, WEFIT counts voice responses alone. Quiet mode uses movement alone and keeps the microphone off. Spoken commands need live listening and can be missed. Tap **Stop** and then **Finish here** to end a workout.

The app estimates effort from the length of your chant. It cannot assess exercise form or give medical advice. People exercising on real phones still need to test it. [How it works, live setup and privacy](app/README.md)

Built for the [Sarvam AI Year-End Hackathon 2026](https://www.sarvam.ai/year-end-hackathon), Track 2 “Hit the Gym”.
