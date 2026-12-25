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
| Say "too much", "a bit more", "water" or "I need more rest" | Changes the next set, or the rest, at once |
| Say रुको (stop), दर्द (pain), "I can't any more", or nothing at all | Stops, and asks if you are okay. It listens for the answer too, and the same "yes" can mean "go on" after one question and "stop here" after another |
| Say something much heavier than "tired" | Ends the workout, stops cheering, and shows Tele-MANAS 14416, the free helpline of the Government of India |

At the end you get a **matchbox label**: one knot and one sun ray for each counted rep, a loose strand where voice or body was missing, and two lines of verse about today.

**Then: when is the next one?** You pick a day and a moment that comes anyway, like your morning tea. The app shows how big that workout will be and can put it in your calendar. After a few workouts it knows which moment really brought you back ("came 4 of 5") and offers that one first. A missed day costs nothing: no streak to lose, no message from us.

Before the first workout there are health questions. Someone who sometimes loses their balance starts sitting down. Before each new move there is one short page: a moving figure, three safety tips and the start button. There is also a **quiet mode**. It counts movement alone and never opens the microphone.

**Try any sentence without moving.** At the end of the demo, and in Settings under "What can I say?", you can tap or type a sentence and see what a workout would do with it: during a set, while resting, and after each of the two questions it asks. It is the same code, not a copy of the answers.

**Your crew answers with you.** Your own earlier shouts, a friend who records on this phone, or a friend far away who sends you a voice note.

## Humdum, the breath twin

Humdum learns one thing about you: how long you can chant on one breath, compared with your own rest. It guesses your breath before you prove it.

- **It learns on your phone.** It keeps a small table of what one rep may cost you, how fast you may recover and how steady your breath is. Each breath updates that table (Bayes' rule). No training run, no cloud, no account.
- **It notices a hard day.** After bad sleep or in the heat one rep can cost more. It learns that within the workout, makes the next set smaller, and forgets it the next day.
- **It must commit first.** Before each breath check it shows a range that should hold 8 of 10 results.
- **It has to earn control.** A simple rule sizes your sets until Humdum has made 5 guesses with at most 1 miss, and has beaten the lazy guess "same as last time". Two misses in a row and the simple rule is back. It tells you both times.
- **Safety speaks last.** Never more than 2 extra reps at once, and a whole workout never grows by more than about a third, or by four reps if that is more. Nothing is added on your first day, in a second workout on the same day, in a set where you stopped, or when answers miss the beat. After two breathless minutes it asks if you want to end.
- **A workout that ended badly makes the next one smaller.** After pain, no breath or no answer, the next one starts lower and says why. If you stopped early, nothing is added.
- **After 15 easy reps it goes slower, not longer.** The same move, fewer times, with a stop at the bottom. Later the stop gets longer, and then there is a fourth set.

It is not a heart rate and not a medical measure.

## How it uses Sarvam

| Product | Job | Without it |
|---|---|---|
| **Saaras v4** (live speech to text) | Understands *what* you say: the chant, "stop", "pain", "why?", "too much" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash** (text to speech) | The caller's voice at three speeds, saved as files so the beat never waits | A drum keeps the beat, the words are shown, and your device's own voice reads the instructions |
| **Sarvam 105B Conversations** | Lines about what **you** want to beat today, new lines each day, and your verse. Code counts the syllables and drops unsafe lines | Saved lines, and no question |
| **Prism** (decisions) | Sorts unclear words into pain, stop, tired, slower or other | After three unclear answers it asks if you are okay |

**Your words, called back.** This is the one part that needs all of Sarvam at once: Saaras hears "आलस" at the start, code checks it for pain first, 105B writes ten lines about it while you warm up, code measures them and drops the bad ones, a second look proofreads, and Bulbul has them ready for your first set. If they come late, the workout does not wait.

**Why we send Saaras no hints.** Saaras can be told which words to expect. When we did that, it reported the expected line for plain panting, and even for silence. Without the hint it returned nothing, which is correct. So the app compares by sound instead: Saaras often writes the shout "हईशा" as "हे शाह!".

**What it costs.** Only voice is sent, never silence. In a test workout of 7 minutes (3 sets, 32 counted reps, a made-up body) the phone sent 164 seconds of sound. At the list price of ₹0.49 a minute that is about **₹1.34**. The saved caller voice costs nothing again. One day is limited to 90 minutes of sound for all visitors together, about ₹44. Change it with `WEFIT_MAX_LISTEN_SECONDS`.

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

The hard day is a very hard one on purpose: every rep costs this body 2.3 times as much as before, and the app is not told. Humdum's first guess is too high, it says so, and the next set goes from 7 to 5. The simple rule would have stayed at 7. The second guess holds, and the next workout goes back up to 7, because one hard day says little about you.

**On a phone** it needs https, because browsers allow the microphone and the motion sensor only there. The `Dockerfile` runs anywhere. For Render, `render.yaml` is ready: New > Blueprint, path `app/render.yaml`, then type the key when it asks.

**A free link without any server.** The page also runs as plain files, for example on GitHub Pages: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`. It then lives at `https://YOUR-NAME.github.io/YOUR-REPO/app/web/`. Counting, breath, Humdum, "Why?", the label and the demo work there, on a phone too. Everything that needs Sarvam live is off: spoken stop and pain, your own words, new lines. The app says that voice stop is off, and the button stays.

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
| Reps of 25 cm or more, fast and slow | 97.4% counted once and at the right time, slow ones 94.8% | 768 **made-up** movements (`npm test` prints both numbers) |
| A shout with no movement | Looks like a very small movement to the sensor in 9 of 300 | **Made-up** shouts (`npm test`) |
| "घुटने में दर्द है" (my knee hurts) during a set | The workout stopped, and that cry was not counted | Live Saaras with a recorded AI voice, once, on 24 December. You need a key to repeat it |

**Does the twin help?** We made up 60 people, let each do 9 workouts, and did that for three groups and eight ways a body may work. The number is the share of sets, from the fourth workout on, that ended in the breath zone we aim for. Run it yourself with `node tests/twin.study.mjs 60 1` (then `60 2` and `60 3`).

| If bodies work like this | Always 8 reps | Simple rule | Plain average of your breaths | WEFIT |
|---|---:|---:|---:|---:|
| As Humdum assumes | 32% | 46% | 50% | **54%** |
| Every rep costs the same | 26% | 33% | 42% | **44%** |
| Late reps cost much more | 37% | 50% | 57% | **60%** |
| Breath comes back fast, then slowly | 26% | 45% | 44% | **51%** |
| One day in three is hard | 34% | 45% | 45% | **49%** |
| Breath grows with practice | 32% | 39% | **46%** | **46%** |
| Breath comes back slowly | 36% | 45% | 51% | **54%** |
| Readings jump twice as much as usual | 32% | 36% | **41%** | 36% |

What this says, plainly: knowing your own breath is most of the gain, and even a plain average gets it. Humdum adds a few points more, tells you how sure it is, and knows how long to rest. When readings jump a lot it loses, and there it mostly hands control back to the simple rule. Its range is meant to hold 8 results in 10 and held 75 to 83%, but only 71 to 72% in that last row. About half of all sets still miss the zone, most of them on the easy side.

**No real, out-of-breath people have tested this yet.** That comes next, and it matters more than every number above.

## The science

- **Where the idea comes from.** In the *counting talk test* you count aloud on one breath, at rest and during exercise, and compare. In [36 adults](https://pubmed.ncbi.nlm.nih.gov/21904237/), moderate to vigorous exercise was at about 40 to 50% of the resting count, or 30 to 40% for people with long breaths.
- **What speaks against it.** In [24 adults on a treadmill](https://pmc.ncbi.nlm.nih.gov/articles/PMC6047967/) the test could not clearly tell moderate from vigorous exercise. A [later study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9002174/) by the same group could tell only some steps apart. So we use it to compare you with yourself, never to name an effort level.
- **Our zone is 40 to 60% of your own rest.** The lower edge follows those studies. The upper edge, 60%, is our own choice, so that sets stay on the easy side.
- **Rest.** [After half squats and other lifts](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4234762/) oxygen use falls quickly at first, then slowly. We use the same kind of curve for breath. The starting value, 75 seconds, is our guess, and your own breaths replace it.
- **What one rep costs** (5% of a breath for a squat) is our guess too. We found no study that measured it, and none with a chant, in Hindi or in Tamil.
- **A day and a moment.** Planning when and where to exercise helps a little. One [review of randomized trials in adults](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6235272/) found a small effect (0.25) when the plan was repeated. In a [trial with 192 adults](https://pubmed.ncbi.nlm.nih.gov/33405284/), about food and not exercise, tying a new habit to a daily routine worked as well as a clock time. So we offer moments, and let your own record decide.

**What is not new.** There are Hindi voice coaches, apps that count reps by voice, and cycling tools that check their own forecasts. [AktivTalk](https://arxiv.org/abs/2604.20302), a research app from 2026, runs the talk test on a phone. We found no app that makes voice and movement prove each rep, bets on your breath before you show it, and runs the real rule again when you ask why. We searched the web, not every store.

We read these studies as summaries, not in full.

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
- `why.js` is the only place that sizes a set. Whatever it decides is written down with its reason.
- `server/lines.json` holds every spoken line. `server/limits.py` caps daily use for everybody and for each visitor.

## Privacy

- Your answers pass through this server to Sarvam AI to be written down. The server does not keep them.
- Silence is not sent. Sound leaves your phone only from half a second before somebody speaks.
- Your workouts, breath model, labels and crew clips are saved only in your browser. Settings can delete them all, or save a copy to a file and bring it back on another phone. Crew clips are not in the copy.
- For your two lines of verse, the server gets the move, which workout it is, whether it got hard, what you wanted to beat and the longest line you answered, and sends them to Sarvam 105B. No name and no numbers of reps or breath.
- What you want to beat today goes to Sarvam to write your lines. The server forgets the lines as soon as your phone has their sound, or after ten minutes. You can switch the question off in Settings.
- Words that the phone cannot sort go to Sarvam Prism, as text.
- If you said "no" to all health questions, your phone remembers the date. It also remembers whether you asked for a gentle start, whether you sometimes lose your balance, and which day and moment you planned. None of this is sent.
- Crew clips leave the phone only if you send one yourself.
- It never scores how loud you are. A soft voice works.

## Honest limits

- **Any loud word counts as an answer, not only the chant.** A breathless person must not fail on pronunciation, and written words arrive too late to count with. At the end you see how often Saaras really wrote हईशा. In the same way the phone feels a rise, not good form: lifting it with your arms can fool it. You can cheat. It is your own rope.
- The first guesses are ours, not yours. What a rep costs you is mostly learned after about two workouts. How fast you recover takes longer.
- 27 of the 45 short instructions in each language have no Sarvam voice yet. `python -m server.prerender hi ta` makes them. Until then your device's own Hindi or Tamil voice reads them, and if it has none, they are only shown.
- Hindi and Tamil lines still need a check by native speakers.
- A loud gym can drown out answers. Use earphones or a quieter spot.
- Work started on 24 December 2026, the day before the hackathon opened.

Letters: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font Licence (`web/fonts/OFL.txt`).
