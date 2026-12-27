# WEFIT

![WEFIT](web/preview.png)

**The workout you answer out loud.** WEFIT calls a line in Hindi or Tamil. You go down on the call, rise on the answer, and shout it back. No camera, no watch, no login.

**Four Sarvam models do the work.** Saaras hears what you shout, Bulbul is the caller's voice, 105B turns your own word into today's lines, and Prism decides what unclear words mean. [What each one does](#how-it-uses-sarvam). Built for the Sarvam AI Year-End Hackathon 2026, Track 2 "Hit the Gym".

> दम लगा के… **हईशा!**

[![A frame of the demo video](docs/demo.jpg)](docs/demo.mp4)

**[Watch the demo, 1:46, with sound](docs/demo.mp4).** An AI voice and a made-up body play the person, and some reps are cut out. Every count, guess and decision was made live by the app while we recorded. The caller's voice was made with Bulbul earlier. The recording ran without a Sarvam key, so nobody's words were understood in it. We added the chant over the title, "Why 5?", the label and the last card afterwards. It is the app's own voice.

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
| Ask **"Kyun?"** (why?) | Shows the rule that really ran, the chance that each number gets too hard, and which breath would have changed the answer |

<details><summary><b>More things you can say</b></summary>

| You say | WEFIT does |
|---|---|
| "Too much" or "I am tired", also in the middle of a set | At most two more reps, and the next set gets smaller |
| While resting: "a bit more", "water" or "I need more rest" | Changes the next set, or the rest, at once |
| रुको (stop), दर्द (pain), "I can't any more", or nothing at all | Stops, and asks if you are okay. It listens for the answer too, and the same "yes" can mean "go on" after one question and "stop here" after another |
| Something much heavier than "tired", like "I am tired of living" | Ends the workout, stops cheering, and shows Tele-MANAS 14416, the free helpline of the Government of India |

</details>

At the end you get a **matchbox label**: one knot and one sun ray for each counted rep, a loose strand where voice or body was missing, and two lines of verse about today.

**Then: when is the next one?** WEFIT offers a day and a moment that comes anyway, like your morning tea, and one tap changes them. The app shows how big that workout will be and can put it in your calendar. After a few workouts it knows which of the moments you tapped really brought you back ("came 4 of 5") and offers that one first. A missed day costs nothing: no streak to lose, no message from us.

Before the first workout there are health questions. Someone who sometimes loses their balance starts sitting down, also when a doctor said light exercise is fine. Before each new move there is one short page: a moving figure, three safety tips and the start button. There is also a **quiet mode**. It counts movement alone and never opens the microphone.

**Try any sentence without moving.** At the end of the demo, and in Settings under "What can I say?", you can tap or type a sentence and see what a workout would do with it: during a set, while resting, and after each of the two questions it asks. It is the same code, not a copy of the answers.

**Your crew answers with you.** Your own earlier shouts, a friend who records on this phone, or a friend far away who sends you a voice note.

## Humdum, the breath twin

Humdum learns one thing about you: how long you can chant on one breath, compared with your own rest. It guesses your breath before you prove it.

- **It learns on your phone.** It keeps a small table of what one rep may cost you, how fast you may recover and how steady your breath is. Each breath updates that table (Bayes' rule). No training run, no cloud, no account.
- **It notices a hard day.** After bad sleep or in the heat one rep can cost more. It learns that within the workout, makes the next set smaller, and forgets it the next day.
- **It must commit first.** Before each breath check it shows a range that should hold 8 of 10 results.
- **It picks the number with the best chance of a good set.** For every number of reps it works out how likely your breath ends between 40% and 60% of your rest, and how likely it gets too hard. It never picks a number with more than one chance in four of "too hard". Only the smallest set, 4 reps, may still carry more. When that happens, the sets get smaller than 4, the workout may end early, the next one has two sets, and WEFIT tells you to talk to a doctor and to choose an easier move. "Why?" shows you both chances.
- **It has to earn trust.** It may make a set smaller from the first day. But until it has made 5 guesses with at most 1 miss, it adds one rep at a time, or two when it is 9 in 10 sure that this is not too hard. Two misses in a row and it is back to one. It tells you both times. After a set that was clearly easy it never makes the next one smaller.
- **Safety speaks last.** Never more than 2 extra reps at once, and a whole workout never grows by more than about a third, or by four reps if that is more (half and six for people who move a lot, or whose muscles were fresh twice in a row). After a clearly shorter day it goes back to your usual size, not above it. Nothing is added on your first day, in a second workout on the same day, on a day when your legs are sore, in a set where you stopped, or when answers miss the beat. After two breathless minutes it asks if you want to end.

Your legs set the limit, not only your breath. If your last workout was less than five days ago, one tap says how your muscles felt after it. After pain, or when your breath did not come back, there is no workout until tomorrow. Pain or lost breath twice within eight workouts, and it names a doctor. [All rules for legs, pain and breaks](docs/RULES.md).

It is not a heart rate and not a medical measure.

## How it uses Sarvam

| Product | Job | Without it |
|---|---|---|
| **Saaras v4** (live speech to text) | Understands *what* you say: the chant, "stop", "pain", "why?", "too much" | Counting still works. The app says that voice stop is off |
| **Bulbul v4 Flash** (text to speech) | The caller's voice at three speeds, saved as files so the beat never waits | A drum keeps the beat, the words are shown, and your device's own voice reads the instructions |
| **Sarvam 105B Conversations** | Lines about what **you** want to beat today, new lines each day, and your verse. Code counts the syllables, and a word list and a second look by the model drop bad lines | Saved lines, and no question |
| **Prism** (decisions) | Sorts unclear words into pain, stop, tired, slower or other. If it is not sure, and it may be danger, the app stops and asks | A whole sentence that nobody understands stops the set, and it asks if you are okay. If people around you talk all the time, it asks Prism only twice a minute after the first six questions, and tells you to say "stop" clearly |

**Your words, called back.** This is the one part that needs all of Sarvam at once: Saaras hears "आलस" at the start, code checks it for pain, Prism checks it for anything dark, 105B writes ten lines about it while you warm up, code measures them and drops the bad ones, a second look proofreads, and Bulbul has them ready for your first set. If they come late, the workout does not wait. If Prism gives no clear answer, nothing is sent to 105B, because nobody should get a joke back when they really need help.

**Why we send Saaras no hints.** Saaras can be told which words to expect. When we did that, it reported the expected line for plain panting, and even for silence. Without the hint it returned nothing, which is correct. So the app compares by sound instead: Saaras often writes the shout "हईशा" as "हे शाह!".

**What it costs.** Silence is never sent. In a test workout of 7 minutes (3 sets, 32 counted reps, a made-up body) the phone sent 164 seconds of sound. At the list price of ₹0.49 a minute that is about **₹1.34**. This is the listening only. The saved caller voice costs nothing again. New lines from your own word, the couplet on the label and unclear words sent to Prism cost extra. We have not measured that part yet, because it needs live calls. One day is limited to 90 minutes of sound for all visitors together, about ₹44. Change it with `WEFIT_MAX_LISTEN_SECONDS`.

**Who could pay.** For one person at home it should stay free. We want to offer the seated and chair mode to homes for older people, for a monthly price for the whole home. That is a plan, not a result: nobody pays yet.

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

The hard day is a very hard one on purpose: every rep costs this body 2.3 times as much as before, and the app is not told. Humdum's first guess is too high, it says so, and the next set goes from 7 to 5 (on a slow computer it can be 4). The simple rule would have stayed at 7. The second guess holds. After the last set your breath allows 7 again, because one hard day says little about you. But the plan for the next day is 3 × 5: 15 squats after today's 12 tries, because your legs set the limit. The page says why.

**On a phone** it needs https, because browsers allow the microphone and the motion sensor only there. The `Dockerfile` runs anywhere. For Render, `render.yaml` in the top folder is ready: New > Blueprint, choose the repo, then type the key when it asks.

**A free link without any server.** The page also runs as plain files, for example on GitHub Pages: Settings > Pages > Deploy from a branch > `main`, folder `/ (root)`. It then lives at `https://YOUR-NAME.github.io/YOUR-REPO/app/web/`. Counting, breath, Humdum, "Why?", the label and the demo work there, on a phone too. Everything that needs Sarvam live is off: spoken stop and pain, your own words, new lines. The app says that voice stop is off, and the button stays.

## Tests

```bash
npm test                                                  # rules, twin, movement and whole workouts (Node 22 or newer)
python -m unittest tests.test_server                      # server, with a fake Saaras: no key or internet needed
node tests/browser_check.cjs http://localhost:8080        # whole workouts in a hidden browser (needs Playwright)
node tests/recovery_check.cjs http://localhost:8080       # a phone call, a missing file, no network, a dead page
node tests/safety_check.cjs http://localhost:8080         # health questions, the red page with 112, the day after pain
```

### What we know, and how

| Check | Result | Kind of test |
|---|---|---|
| Voice without movement, movement without voice | Not counted, in both cases | Real browser, a robot at the microphone and motion sensor |
| Reps of 25 cm or more, fast and slow | 97.4% counted once and at the right time, slow ones 94.8% | 768 **made-up** movements (`npm test` prints both numbers) |
| A shout with no movement | Looks like a very small movement to the sensor in 9 of 300 | **Made-up** shouts (`npm test`) |
| "घुटने में दर्द है" (my knee hurts) during a set | The workout stopped, and that cry was not counted | Live Saaras with a recorded AI voice, once, on 24 December. You need a key to repeat it |

**Does the twin help?** We made up 60 people and let each do 9 workouts, in three groups and eleven ways a body may work. The number is the share of sets that ended in the breath zone we aim for. In brackets: sets that were too hard.

| | Always 8 reps | Simple rule | Two plain averages | WEFIT |
|---|---:|---:|---:|---:|
| Only the skill of picking a number | 29% (15) | 48% (9) | 67% (7) | **68%** (6) |
| The whole app, with every limit for the legs | 30% (12) | 31% (5) | **40%** (4) | 37% (3) |

Most of the gain is knowing your own breath, and two plain averages get nearly all of it. Humdum is better on a hard day (64% against 55%) and when somebody gets fitter (53% against 45%), and it can say how sure it is. In the whole app it is a little more careful and reaches the zone a little less often. [All eleven kinds of bodies, and why](docs/STUDY.md). Run it yourself: `node tests/twin.study.mjs 60 1`.

**No real, out-of-breath people have tested this yet.** That comes next, and it matters more than every number above.

## The science

- **Where the idea comes from.** In the *counting talk test* you count aloud on one breath, at rest and during exercise, and compare. The people in these studies were healthy, most of them young, and did steady exercise such as walking or running. In [36 adults](https://pubmed.ncbi.nlm.nih.gov/21904237/), moderate to vigorous exercise was at about 40 to 50% of the resting count, or 30 to 40% for people with long breaths.
- **What speaks against it.** In [24 adults on a treadmill](https://pmc.ncbi.nlm.nih.gov/articles/PMC6047967/) the test could not clearly tell moderate from vigorous exercise. A [later study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9002174/) by the same group could tell only some steps apart. So we use it to compare you with yourself, never to name an effort level.
- **Our zone is 40 to 60% of your own rest.** The lower edge follows those studies. The upper edge, 60%, is our own choice, so that sets stay on the easy side.
- **Rest.** In [14 trained men](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4234762/) oxygen use after half squats to the limit fell back along one smooth curve: fast at first, then slower and slower. We use the same kind of curve for breath. The starting value, 75 seconds, is our guess, and your own breaths replace it.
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
- `why.js` is the place that sizes a set. Only "too much" in the middle of a set is cut in `session.js`. Whatever it decides is written down with its reason.
- `server/lines.json` holds every spoken line. `server/limits.py` caps daily use for everybody and for each visitor.

## Privacy

- What you say passes through this server to Sarvam AI to be written down, and so does anybody who speaks near the phone. The server does not keep it.
- Silence is not sent. Sound leaves your phone from half a second before somebody speaks. A door or a pan that is clearly louder than the room goes too, because a whispered "stop" must not be missed.
- Your workouts, breath model, labels and crew clips are saved only in your browser. Settings can delete them all, or save a copy to a file and bring it back on another phone. Crew clips, your plan and your settings are not in the copy.
- For your two lines of verse, the server gets the move, which workout it is, whether it got hard, what you wanted to beat and the longest line you answered, and sends them to Sarvam 105B. No name and no numbers of reps or breath. In quiet mode it is not asked, and nothing leaves your phone.
- What you want to beat today goes to Sarvam to write your lines. The server forgets the lines as soon as your phone has their sound, or after ten minutes. You can switch the question off in Settings.
- Words that the phone cannot sort go to Sarvam Prism, as text.
- If you said "no" to all health questions, your phone remembers the date. It also remembers how much you move, whether you asked for a gentle start, whether you sometimes lose your balance, the day when something hurt, how your muscles felt, and which day and moment you planned. None of this is sent.
- Crew clips leave the phone only if you send one yourself.
- It never scores how loud you are. A soft voice works.

## Honest limits

- **Any loud word counts as an answer, not only the chant.** A breathless person must not fail on pronunciation, and written words arrive too late to count with. At the end you see how often Saaras really wrote हईशा. In the same way the phone feels a rise, not good form: lifting it with your arms can fool it. You can cheat. It is your own rope.
- The first guesses are ours, not yours. What a rep costs you is mostly learned after about two workouts. How fast you recover takes longer.
- 32 of the 50 short instructions in each language have no Sarvam voice yet. `python -m server.prerender hi ta` makes them. Until then your device's own Hindi or Tamil voice reads them, and if it has none, they are only shown. The short words around a guess ("I guess", "right", "you had less") are only shown until then.
- **It can miss a danger word.** Pain and danger are found by a word list on the phone and by a second look from Sarvam Prism. We tried more than 450 sentences that AI reviewers wrote in Hindi, Tamil and English, and added what was missing. People will always say it in a new way, so the big Stop button is always there.
- Lines written by the model pass a word list and a second look too. Neither is perfect.
- Hindi and Tamil lines still need a check by native speakers.
- A loud gym can drown out answers. Use earphones or a quieter spot.
- The daily limits protect the owner's Sarvam credit. They are counted in the server's memory, so they start again when the server restarts, and a free host that falls asleep does that. By default three busy visitors can use up the listening of one day. Counting and the Stop button go on without it.
- Work started on 24 December 2026, the day before the hackathon opened.

Letters: [Anek](https://github.com/EkType/Anek) by Ek Type, SIL Open Font Licence (`web/fonts/OFL.txt`).
