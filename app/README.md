# WEFIT

**The workout you answer out loud.** WEFIT calls a line, you rise and shout the answer, and the way you answer sets the pace. It speaks Hindi and Tamil and is powered by [Sarvam AI](https://docs.sarvam.ai).

> दम लगा के… **हईशा!**

Built for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym".

*Wellness guide, not medical advice.*

## Why

Work crews and boat crews have long used call-and-answer chants to move together. WEFIT turns that into a coach: if you can answer a long line in one breath, you have more to give. If you cannot, it eases off. There is nothing to wear, and you do not look at a screen while you move.

## What it does

| Feature | What happens | What you get |
|---|---|---|
| **Do Gawah** (two witnesses) | A rep counts only when your voice and your movement arrive together | A count you can trust |
| **Saans Seedhi** (breath ladder) | One breath now is compared with one breath at your own rest | Effort without a watch |
| **Zinda Caller** (live caller) | The middle value of your last three answers sets line length, speed and set size. Rest ends when you can answer a long line whole | A pace that fits today |
| **Khamoshi Guard** (silence guard) | Silence, "रुको" or "दर्द" stops the workout and it asks if you are okay | Safer solo workouts |
| **Toli** (crew) | Your own earlier shouts, and friends recorded on this phone, answer just after you | Company when alone |
| **Gaatha** (ballad) | Each workout adds a couplet to your story. Missed days never erase it | A reason to come back |

It never scores how loud you are. Soft voices work.

## How it uses Sarvam

| Product | Job |
|---|---|
| **Saaras v4** (live speech to text) | Writes down each answer with word times. This gives syllables per breath and hears "stop" or "pain" |
| **Bulbul v4 Flash** (text to speech) | The caller's voice, made ahead of time at three speeds and saved as files |
| **Sarvam 105B Conversations** | Writes new lines each day and your couplet. Code then counts syllables and drops unsafe lines |
| **Prism** (decisions) | Sorts unclear words into stop, pain, tired, slower or other |

The phone times voice and movement by itself, so the beat never waits for the network. Saaras confirms, corrects and guards a few seconds later. If Saaras is offline, the workout still runs and says so.

## Run it

You need Python 3.10 or newer and a [Sarvam API key](https://indus.sarvam.ai/developer).

```bash
pip install -r requirements.txt
cp .env.example .env        # then paste your key into .env
python -m server.prerender hi ta    # optional: makes any missing voice clips
python -m uvicorn server.main:app --port 8321
```

Open <http://localhost:8321> and tap **Watch a demo**. It needs no microphone and no movement: a recorded voice plays the user, and the app and Saaras hear it live.

To use a phone, serve it over **https**. Browsers only allow the microphone and motion sensor on https or localhost.

## Tests

```bash
npm test                                   # workout rules and whole workouts, needs Node 22 or newer
python -m unittest tests.test_server       # server, with a fake Saaras: no key or internet needed
python tests/browser_check.py http://localhost:8321 out 'demo=?act={}&lang=hi'   # real workout in hidden Chrome
```

### What we measured (24 December 2026)

These runs used recorded voices and made-up movement, with live Saaras, Prism and 105B.

| Check | Result |
|---|---|
| Hindi demo workout | 9 of 9 reps counted, all 10 spoken answers recognised by Saaras |
| Tamil chair demo | 9 of 9 reps counted, all 10 spoken answers recognised by Saaras |
| Voice without movement | 0 reps counted, as intended |
| "घुटने में दर्द है" during a set | Workout stopped, and that cry was not counted as a rep |
| Going silent | Asked "All okay?" after two missed answers, then ended by itself |
| Saaras reply time after an answer | Mostly 0.2 to 0.6 s on a good connection, 2 to 7 s on a weak one |

**Why we send Saaras no hints.** Saaras can be told which words to expect. When we hinted the expected line, it reported that line for plain panting, and even for silence. Without the hint it returned nothing, which is correct. An honest witness matters more here than perfect spelling, so the app compares answers by sound instead: Saaras often writes the shout "हईशा" as "हे शाह!".

## How it fits together

```
microphone ─ mic-worklet.js ─ voice.js (when did you speak?) ─┐
motion ───── motion.js (when did you rise?) ──────────────────┤
                                                              ├─ session.js + engine.js ─ next call, rest or stop
Saaras ───── server/main.py /ws/listen ─ guard.js (what?) ────┘
```

`web/` has no build step. `web/demo-test/` holds three short test recordings made with Bulbul. `server/lines.json` holds every spoken line. `server/limits.py` caps daily use so a public link cannot drain your credits.

## Privacy

- Live answers pass through this server to Sarvam AI. The server does not save them.
- Your ballad, workout days and crew clips stay in your browser. You can delete them in Settings.
- The page loads its fonts from Google Fonts.

## Honest limits

- The breath bands (60% and 40% of your own rest) are our starting guess, not a medical measure.
- Hindi and Tamil lines still need a check by native speakers.
- A loud gym can drown out the answers. Use earphones or a quieter spot.
- Tested so far with recorded voices and made-up movement. Tests with real, out-of-breath people come next.
- Work started on 24 December 2026, the day before the hackathon opened.
