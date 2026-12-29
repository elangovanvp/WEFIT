# WEFIT

**WEFIT is a workout you answer out loud.** It calls a line in Hindi or Tamil. You go down on the call, then rise and answer back.

> दम लगा के… **हईशा!**

[![18 seconds of the demo: a shout without movement does not count, and after a wrong guess the next set is smaller](docs/demo.gif)](docs/demo.mp4)

**[Watch the demo, 1:46, with sound](docs/demo.mp4).** An AI voice and a made-up body play the person, and some reps are cut out. It was recorded without a Sarvam key, so nobody's words were understood in it. Every count, guess and decision was made live by the app. The video shows the screens as they were before the current design.

No camera, no watch, no login. Built with four Sarvam products for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym". *This wellness prototype cannot assess form or give medical advice.*

## Who it is for

Someone who works out alone at home, thinks in Hindi or Tamil, and quits because nobody is there. Work crews and boat crews have long used call and answer to move together. WEFIT brings the crew back, and it listens.

## What happens in a workout

| You do | WEFIT does |
|---|---|
| Say what you want to beat today, like "आलस" (laziness) | With live services, turns your words into today's lines. Skip it by saying nothing |
| Rise and shout **हईशा!** | With both inputs available, counts a rep when your voice and the phone's rise arrive within 1.1 seconds of each other. On screen they are two strands of one rope, and a counted rep is a knot |
| Finish a set, then chant on one breath | Shows its **guess first**, then measures you against it |
| Rest | Waits longer after a harder set, and until Humdum expects most of your breath back. Then you go on when a whole line comes out on one breath |
| Ask **"Kyun?"** (why?) | Shows the rule that ran, the model's estimate for each option, and which chant duration would have changed the answer |

- **Without usable motion input** your voice counts alone. In **quiet mode** your movement counts alone, and the microphone stays off.
- **Humdum** is the part that guesses your breath. It is a small table on your phone that each breath updates, with no cloud. Safety rules have the last word. [How it decides](docs/HOW_IT_DECIDES.md)
- **At the end** you get a label with a knot for each counted rep, and a day for the next workout.

What to look for in the demo is the sequence. WEFIT checks two signals, predicts the next chant before it hears it, then reruns the decision with a different result when you ask why. [Related work](docs/SCIENCE.md#what-is-not-new)

## The day around the workout

| Screen | What you can do |
|---|---|
| **Today** | See what is next on one line of the day. Tap "10 minutes", "slept badly", "gym closed" or "no paneer" and only what is still ahead changes. Undo puts it back |
| **Train** | Watch 22 moves in 3D, turn them, slow them down. Log sets, rest on a ring, see your last and best |
| **Food** | 73 Indian dishes with portions in idlis and katoris. Log in one tap, swap what is not available, or photograph a plate and correct what it guessed |
| **Sleep** | Plan the night on a 24-hour dial, log last night, set a foreground reminder or save a calendar file |
| **Progress** | Days trained, bests, muscles worked and a short weekly review, from what you logged and nothing else |
| **Coach** | Type or speak to Tara. She shows the changed plan first, and saves it when you accept |

Tara can be made small or switched off, her voice is off until you turn it on, and Settings has a light theme and a switch for motion.

## How it uses Sarvam

| Product | Job | When it is away |
|---|---|---|
| **Saaras v4**, live speech to text | Understands what you say: the chant, "stop", "pain", "why?" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash**, text to speech | The caller's voice, saved as files so the beat never waits | A drum keeps the beat, and the words are shown |
| **Sarvam 105B Conversations** | Lines about what you want to beat today, and your verse | Saved lines, and no question |
| **Prism**, decisions | Sorts unclear words into pain, stop, tired, slower or other | A whole sentence that nobody understands stops the set |
| **Sarvam 105B**, chat | Turns what you tell the coach into a proposed change, when the phone could not. Asks before the first use | The phone's own understanding of English, Hindi and Tamil |
| **Gemma 4** on Sarvam, pictures | Suggests the dishes in a photo of your plate. Asks every time | You pick the dishes yourself |

![Three screens from a live test: Saaras heard the Hindi shout, Saaras heard a whole Tamil line, and the red page after "stop, my knee hurts"](docs/live.png)

**Earlier live Sarvam test, 28 December 2026.** A synthetic voice said "रुको, घुटने में दर्द है" (stop, my knee hurts). The red screen appeared 3.1 seconds after the first word. The Tamil example took the same time. Each phrase was tried once. [Test conditions and results](docs/SARVAM.md#the-live-test)

Saaras often writes the shout "हईशा" as "हे शाह!", so the app compares sounds. [How your word goes through all four, and what it costs](docs/SARVAM.md)

## Run it

Follow the [Windows, macOS or Linux setup](../README.md#try-it) with Git and Python 3.11 or newer. Open <http://localhost:8080> and tap **Watch the demo**. Neither a key nor a microphone is needed. To use a different port, set `PORT` in the environment before starting the server.

For live listening, check the [data policy and usage limits](docs/SARVAM.md#what-leaves-your-phone) first. In the `app` folder, copy `.env.example` to `.env`, set `SARVAM_API_KEY` privately with a [Sarvam key](https://indus.sarvam.ai/developer) and restart the server. A key can incur charges even during a simulated workout. For a phone on a different machine, use [HTTPS](docs/SARVAM.md#put-it-online).

## What is tested

| What | Checks |
|---|---:|
| Rules, planner, food arithmetic, breath twin, movement, storage and workouts in code (`npm test`) | 309 |
| Server with simulated provider responses | 82 |
| Whole workouts in a real browser, a robot at the microphone and motion sensor | 7 |
| Recovery: a phone call, a missing file, no network | 7 |
| Safety: health questions, the red page with 112, the day after pain | 6 |
| Offline reps in both languages, microphone cancellation and deletion in two tabs | 6 |

[Results and test boundaries](docs/VALIDATION.md) · [Reproduction commands](docs/SCIENCE.md#run-the-tests). **We still need to test with people exercising on real phones.**

We also compared Humdum with simpler rules on made-up people. In the whole app two plain averages were slightly ahead: 40% of sets in the breath zone we aim for, against 37% for WEFIT. [The tables, and why](docs/SCIENCE.md#does-the-twin-help)

## Privacy

- Live listening can send your voice, nearby speech and loud noises through this server to Sarvam. The server does not save the recordings or transcripts. Sarvam has a separate [workspace retention policy](https://docs.sarvam.ai/api/platform/data-retention).
- A photo of your plate goes to Sarvam only after you tap **Agree and send**, with location and camera details removed. Coach messages the phone cannot understand, with today's plan, go only after you agree once. You can switch that off. With coach voice on, the line Tara reads goes to Sarvam.
- Your workout history, model and optional Crew clips are stored in the browser. Settings can delete them. A history export is a readable file. Keep it private.
- A topic, unclear words and selected workout details may go to Sarvam for new lines, interpretation and the closing verse.
- Quiet mode keeps the microphone off and workout details local. It still downloads app files and voice prompts. [Full data flow](docs/SARVAM.md#what-leaves-your-phone)

## Honest limits

- **It can miss a danger word.** Spoken commands need a working live connection. Tap **Stop**, then **Finish here** to end a workout.
- Any loud word counts as an answer, and lifting the phone with your arms can fool it. A loud gym can drown out answers.
- How much a rep changes your chant starts as an estimate. We have no human results for how fast the model learns.
- 32 of the 50 short instructions per language lack bundled Sarvam audio. Without live generation they use the device voice or text.
- Native speakers still have to check the Hindi and Tamil lines.
- Food values are approximate reference values, not laboratory figures, and a photo cannot show every ingredient.
- The app cannot set your phone's alarm. Its reminders ring only while it is open.
- Work started on 24 December 2026, the day before the hackathon opened. [All limits](docs/HOW_IT_DECIDES.md#all-honest-limits)

## Read more

[How it decides](docs/HOW_IT_DECIDES.md) · [Sarvam, costs, hosting](docs/SARVAM.md) · [Science and tests](docs/SCIENCE.md) · [Rules for legs and pain](docs/RULES.md) · [The study](docs/STUDY.md)

Letters: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font Licence (`web/fonts/OFL.txt`). 3D: [three.js](https://github.com/mrdoob/three.js) r188, MIT (`web/vendor/three.LICENSE.txt`). The figures, the companion and the dish pictures are drawn by this project's own code (`tools/render_dishes.mjs` draws the dishes again).
