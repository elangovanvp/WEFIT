# WEFIT

**WEFIT is a workout you answer out loud: it calls a line in Hindi or Tamil, you go down on the call, then you rise and shout the answer back.**

> दम लगा के… **हईशा!**

[![18 seconds of the demo: a shout without movement does not count, and after a wrong guess the next set is smaller](docs/demo.gif)](docs/demo.mp4)

**[Watch the demo, 1:46, with sound](docs/demo.mp4).** An AI voice and a made-up body play the person, and some reps are cut out. It was recorded without a Sarvam key, so nobody's words were understood in it. Every count, guess and decision was made live by the app.

No camera, no watch, no login. Built with four Sarvam products, for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym". *Wellness guide, not medical advice.*

## Who it is for

Someone who works out alone at home, thinks in Hindi or Tamil, and quits because nobody is there. Work crews and boat crews have long used call and answer to move together. WEFIT brings the crew back, and it listens.

## What happens in a workout

| You do | WEFIT does |
|---|---|
| Say what you want to beat today: "आलस" (laziness), "exam stress" | Turns your words into today's lines and calls them back at you. Skip it by saying nothing |
| Rise and shout **हईशा!** | Counts the rep only if your voice **and** your movement arrive together. On screen they are two strands of one rope, and a counted rep is a knot |
| Finish a set, then chant on one breath | Shows its **guess first**, then measures you against it |
| Rest | Waits longer after a harder set, and until Humdum expects most of your breath back. Then you go on when a whole line comes out on one breath |
| Ask **"Kyun?"** (why?) | Shows the rule that really ran, the chance that each number gets too hard, and which breath would have changed the answer |

- **On a laptop without a motion sensor** your voice counts alone. In **quiet mode** your movement counts alone, and the microphone stays off.
- **Humdum** is the part that guesses your breath. It is a small table on your phone that each breath updates, with no cloud. Safety rules have the last word. [How it decides](docs/HOW_IT_DECIDES.md)
- **At the end** you get a label with a knot for each counted rep, and a day for the next workout.

We found no app that makes voice and movement prove each rep, bets on your breath before you show it, and runs the real rule again when you ask why. We searched the web, not every store. [What is not new](docs/SCIENCE.md#what-is-not-new)

## How it uses Sarvam

| Product | Job | When it is away |
|---|---|---|
| **Saaras v4**, live speech to text | Understands what you say: the chant, "stop", "pain", "why?" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash**, text to speech | The caller's voice, saved as files so the beat never waits | A drum keeps the beat, and the words are shown |
| **Sarvam 105B Conversations** | Lines about what you want to beat today, and your verse | Saved lines, and no question |
| **Prism**, decisions | Sorts unclear words into pain, stop, tired, slower or other | A whole sentence that nobody understands stops the set |

![Three screens from a live test: Saaras heard the Hindi shout, Saaras heard a whole Tamil line, and the red page after "stop, my knee hurts"](docs/live.png)

**A real input and output, live with Sarvam, on 28 December.** In, during a set: "रुको, घुटने में दर्द है" (stop, my knee hurts). Out: the red page on the right, 3.1 seconds after the first word. Tamil worked the same way. The voice was a computer voice, not a person, one time for each language. [The whole live test](docs/SARVAM.md#the-live-test)

Saaras often writes the shout "हईशा" as "हे शाह!", so the app compares sounds. [How your word goes through all four, and what it costs](docs/SARVAM.md)

## Run it

You need Git and Python 3.11 or newer. The demo runs without a key. Live listening needs a [Sarvam API key](https://indus.sarvam.ai/developer).

```bash
git clone https://github.com/elangovanvp/WEFIT.git
cd WEFIT/app
python3 -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                 # then paste your key into .env. The demo also runs without a key
python -m server.prerender hi ta     # optional: makes the voice clips that are missing (64 lines, 3,400 characters of Bulbul)
python -m server.main                # open http://localhost:8080, stop with Ctrl+C
```

Open <http://localhost:8080> and tap **Watch the demo**. It needs no microphone. Port 8080 busy? `PORT=8090 python -m server.main`. A phone needs https: [put it online](docs/SARVAM.md#put-it-online).

## What is tested

| What | Checks |
|---|---:|
| Rules, breath twin, movement, and whole workouts in code (`npm test`) | 232 |
| Server, with a fake Saaras | 60 |
| Whole workouts in a real browser, a robot at the microphone and motion sensor | 7 |
| Recovery: a phone call, a missing file, no network | 7 |
| Safety: health questions, the red page with 112, the day after pain | 6 |

[All commands](docs/SCIENCE.md#run-the-tests). **No real, out-of-breath people have tested this yet.** That comes next, and it matters more than every number above.

We also compared Humdum with simpler rules on made-up people. In the whole app two plain averages were slightly ahead: 40% of sets in the breath zone we aim for, against 37% for WEFIT. [The tables, and why](docs/SCIENCE.md#does-the-twin-help)

## Privacy

- What you say goes through this server to Sarvam AI to be written down, and so does anybody who speaks near the phone. The server does not keep it.
- Silence is not sent. A loud door or pan can be.
- Your workouts and breath model are saved only in your browser. Settings can delete them.
- Your word for today, unclear words and a few facts for your verse also go to Sarvam. Those facts hold no name and no numbers of reps or breath.
- In quiet mode nothing leaves your phone. [Everything about your data](docs/SARVAM.md#what-leaves-your-phone)

## Honest limits

- **It can miss a danger word.** The big Stop button is always there.
- Any loud word counts as an answer, and lifting the phone with your arms can fool it. A loud gym can drown out answers.
- What a rep costs you starts as our guess. It is mostly learned after about two workouts.
- 32 of the 50 short instructions in each language have no Sarvam voice yet. Your device's own voice reads them, or they are only shown.
- Native speakers still have to check the Hindi and Tamil lines.
- Work started on 24 December 2026, the day before the hackathon opened. [All limits](docs/HOW_IT_DECIDES.md#all-honest-limits)

## Read more

[How it decides](docs/HOW_IT_DECIDES.md) · [Sarvam, costs, hosting](docs/SARVAM.md) · [Science and tests](docs/SCIENCE.md) · [Rules for legs and pain](docs/RULES.md) · [The study](docs/STUDY.md)

Letters: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font Licence (`web/fonts/OFL.txt`).
