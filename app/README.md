# WEFIT

![WEFIT](web/preview.png)

**The workout you answer out loud.** WEFIT calls a line in Hindi or Tamil. You go down on the call, rise on the answer, and shout it back. No camera, no watch, no login. Built with [Sarvam AI](https://docs.sarvam.ai) for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym".

> दम लगा के… **हईशा!**

*Wellness guide, not medical advice.*

## Who it is for

Someone who works out alone at home, thinks in Hindi or Tamil, and quits because nobody is there. Work crews and boat crews have long used call and answer to move together. WEFIT brings the crew back, and it listens.

## What happens in a workout

| You do | WEFIT does |
|---|---|
| Say what you want to beat today: "आलस" (laziness), "exam stress" | Turns your words into today's lines and calls them back at you. Skip it by saying nothing |
| Rise and shout **हईशा!** | Counts the rep only if your voice **and** your movement arrive together. On screen they are two strands of one rope, and a counted rep is a knot |
| Finish a set, then chant on one breath | Shows its **guess first**, then measures you against it |
| Rest | Waits longer after a harder set, and until Humdum expects most of your breath back. Then you go on when a whole line comes out on one breath |
| Ask **"Kyun?"** (why?) | Shows the rule that really ran, and which breath would have changed the answer |
| Say "too much", "a bit more" or "I need more rest" | Changes the next set, or the rest, at once |
| Say रुको, दर्द, or nothing at all | Stops, and asks if you are okay. It listens for the answer too |
| Say something much heavier than "tired" | Ends the workout, stops cheering, and shows Tele-MANAS 14416, the free helpline of the Government of India |

At the end you get a **matchbox label**: one knot and one sun ray for each counted rep, a loose strand where voice or body was missing, and two lines of verse about today.

Before each new move there is one short page: a moving figure, three safety tips and the start button. There is also a **quiet mode**. It counts movement alone and never opens the microphone.

**Your crew answers with you.** Your own earlier shouts, a friend who records on this phone, or a friend far away who sends you a voice note.

## Humdum, the breath twin

Humdum learns one thing about you: how long you can chant on one breath, compared with your own rest.

- **It learns on your phone.** It keeps a small table of what one rep may cost you and how fast you may recover, and each breath updates that table (Bayes' rule). No training run, no cloud, no account.
- **It must commit first.** Before each breath check it shows a range that should hold 8 of 10 results.
- **It has to earn control.** A simple rule sizes your sets until Humdum has made 5 guesses with at most 1 miss, and has beaten the lazy guess "same as last time". Two misses in a row and the simple rule is back. It tells you both times.
- **Safety speaks last.** Never more than 2 extra reps at once, and a whole workout never grows by more than about a third. Nothing is added on your first day, in a set where you stopped, or when answers miss the beat. After two breathless minutes it asks if you want to end.
- **A bad day makes the next day smaller.** If a workout ended with pain, without breath or without an answer, the next one starts lower and says why. If you stopped early, nothing is added.
- **After 15 easy reps it goes slower, not longer.** The same move, fewer times, with a stop at the bottom.

It is not a heart rate and not a medical measure.

## How it uses Sarvam

| Product | Job | Without it |
|---|---|---|
| **Saaras v4** (live speech to text) | Understands *what* you say: the chant, "stop", "pain", "why?", "too much" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash** (text to speech) | The caller's voice at three speeds, saved as files so the beat never waits | A drum keeps the beat and the words are shown |
| **Sarvam 105B Conversations** | Lines about what **you** want to beat today, new lines each day, and your verse. Code counts the syllables and drops unsafe lines | Saved lines, and no question |
| **Prism** (decisions) | Sorts unclear words into pain, stop, tired, slower or other | After three unclear answers it asks if you are okay |

**Your words, called back.** This is the one part that needs all of Sarvam at once: Saaras hears "आलस" at the start, code checks it for pain first, 105B writes ten lines about it while you warm up, code measures them and drops the bad ones, a second look proofreads, and Bulbul has them ready for your first set. If they come late, the workout does not wait.

**Why we send Saaras no hints.** Saaras can be told which words to expect. When we did that, it reported the expected line for plain panting, and even for silence. Without the hint it returned nothing, which is correct. So the app compares by sound instead: Saaras often writes the shout "हईशा" as "हे शाह!".

## Run it

You need Python 3.11 or newer and a [Sarvam API key](https://indus.sarvam.ai/developer).

```bash
cd app
pip install -r requirements.txt
cp .env.example .env                 # then paste your key into .env
python -m server.prerender hi ta     # makes any voice clips that are missing
python -m server.main                # http://localhost:8080
```

Please start a public server this way too. Plain `uvicorn` also works, but it prints every visitor's address.

Open <http://localhost:8080> and tap **Watch the demo**. It needs no microphone. An AI voice and a made-up body play somebody who comes back for the fourth time, on a hard day. Their earlier workouts are made up too, and the screen says all of this. What the app does with them is live: every count, guess and decision is worked out while you watch.

**On a phone** it needs https, because browsers allow the microphone and the motion sensor only there. The `Dockerfile` runs anywhere. For Render, `render.yaml` is ready: New > Blueprint, path `app/render.yaml`, then type the key when it asks.

## Tests

```bash
npm test                                                  # rules, twin, movement and whole workouts (Node 22 or newer)
python -m unittest tests.test_server                      # server, with a fake Saaras: no key or internet needed
node tests/browser_check.cjs http://localhost:8080        # whole workouts in a hidden browser (needs Playwright)
node tests/recovery_check.cjs http://localhost:8080       # a phone call, a missing file, no network, a dead page
```

### What we know, and how

| Check | Result | Kind of test |
|---|---|---|
| Voice without movement, movement without voice | Not counted, in both cases | Real browser, a robot at the microphone and motion sensor |
| Reps of 25 cm or more, fast and slow | 96.6% counted once and at the right time (59.1% before 25 December) | 2,250 **made-up** movements |
| Sets that ended in the aimed breath zone, from the fourth workout on | Always 8 reps: 19 to 39%. Simple rule: 32 to 54%. With Humdum: 43 to 66%, better than the rule in 11 of 12 comparisons | 3 groups of 60 **made-up** people in 4 kinds of body (`node tests/twin.study.mjs`) |
| The same, for people who find a squat much easier than we assumed | Always 8 reps: 7 to 24%. Simple rule: 17 to 45%. With Humdum: 26 to 49%, better in 7 of 8. Most sets are too easy for them, because we grow slowly on purpose | 2 groups of 60 **made-up** people (`node tests/twin.study.mjs 60 7 0.03`) |
| Humdum's range held the result (it aims for 80%) | 75 to 79% | The same made-up people |
| Spoken answers recognised by Saaras in the demo | 10 of 10 in Hindi, 10 of 10 in Tamil (24 December) | Live Saaras, recorded voice |
| "घुटने में दर्द है" during a set | Workout stopped, that cry was not counted (24 December) | Live Saaras, recorded voice |

**No real, out-of-breath people have tested this yet.** That comes next, and it matters more than every number above.

## How it fits together

```
microphone ─ mic-worklet.js ─ voice.js   when did you speak? ─┐
motion ───── motion.js                   when did you rise? ──┤
                                                              ├─ session.js ─┬─ twin.js   what will your breath be?
Saaras ───── server/main.py ─ guard.js   what did you say? ───┘              ├─ why.js    how many reps next, and why
                                                                             └─ stage.js + rope.js   what you see
```

- `web/` has no build step, no framework and no outside requests. Fonts are in the folder.
- `session.js` gets sound, sensors and screen from outside, so whole workouts run in tests without a phone.
- `why.js` is the only place that changes a set. Whatever it decides is written down with its reason.
- `server/lines.json` holds every spoken line. `server/limits.py` caps daily use for everybody and for each visitor.

## Privacy

- Your answers pass through this server to Sarvam AI to be written down. The server does not keep them.
- While you rest, only speech is sent. Silence is not.
- Your workouts, breath model, labels and crew clips are saved only in your browser. Settings deletes them all.
- For your two lines of verse, the server gets the move, the number of reps, which workout it is and the longest line you answered, and sends them to Sarvam 105B. No name, and it keeps nothing.
- What you want to beat today goes to Sarvam to write your lines. The server keeps neither the words nor the lines, and it hands out their sound once. You can switch the question off in Settings.
- Crew clips leave the phone only if you send one yourself.
- It never scores how loud you are. A soft voice works.

## Honest limits

- The breath zones (40% and 60% of your own rest) come from talk-test studies with walking, running and cycling. We found no study with squats or with chants, so they are a starting point.
- The first guesses are ours, not yours. After about two workouts they are mostly yours.
- A shout alone can look like a very small movement to the sensor, about 4 times in 100 in our made-up test.
- Hindi and Tamil lines still need a check by native speakers.
- A loud gym can drown out answers. Use earphones or a quieter spot.
- Work started on 24 December 2026, the day before the hackathon opened.

Letters: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font Licence (`web/fonts/OFL.txt`).
