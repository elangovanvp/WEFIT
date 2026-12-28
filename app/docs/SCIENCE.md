# What is tested, and the science

[Back to the README](../README.md)

**No real, out-of-breath people have tested this yet.** That comes next, and it matters more than every number on this page.

On this page: [run the tests](#run-the-tests) · [what we know, and how](#what-we-know-and-how) · [does the twin help?](#does-the-twin-help) · [the science](#the-science) · [what is not new](#what-is-not-new)

## Run the tests

Run these in the folder `app`, with the [Python environment](../README.md#run-it) active. The browser checks simulate the user. Use a local server with no Sarvam key for predictable offline results and no paid requests.

```bash
npm test                                                  # rules, twin, movement and whole workouts (Node 22 or newer)
python -m unittest tests.test_server                      # server, with a fake Saaras: no key or internet needed
npm ci                                                    # install the pinned browser test tools
npx playwright install chromium --only-shell              # once per computer or Playwright version
# Start python -m server.main in another terminal before the next three commands.
node tests/browser_check.cjs http://localhost:8080        # whole workouts in a hidden browser (needs Playwright)
node tests/recovery_check.cjs http://localhost:8080       # a phone call, a missing file, no network, a dead page
node tests/safety_check.cjs http://localhost:8080         # health questions, the red page with 112, the day after pain
node tests/readiness_check.cjs http://localhost:8080      # late microphone permission and first offline rep in both languages
```

## What we know, and how

| Check | Result | Kind of test |
|---|---|---|
| Voice without movement, movement without voice | Not counted, in both cases | Real browser, a robot at the microphone and motion sensor |
| Reps of 25 cm or more, fast and slow | 97.4% counted once and at the right time, slow ones 94.8% | 768 **made-up** movements (`npm test` prints both numbers) |
| A shout with no movement | Looks like a very small movement to the sensor in 9 of 300 | **Made-up** shouts (`npm test`) |
| "घुटने में दर्द है" (my knee hurts) during a set | The workout stopped, and that cry was not counted | Live Saaras with a recorded AI voice, once, on 24 December. You need a key to repeat it |
| "Stop, my knee hurts" during a set, in Hindi and in Tamil | The red page, 3.1 s after the first word | [Live Saaras with a computer voice](SARVAM.md#the-live-test), once for each language, on 28 December |

## Does the twin help?

"The twin" is Humdum, the part that guesses your breath. [How it works](HOW_IT_DECIDES.md#humdum-the-breath-twin)

We made up 60 people and let each do 9 workouts, in three groups and eleven ways a body may work. The number is the share of sets that ended in the breath zone we aim for. In brackets: sets that were too hard.

| | Always 8 reps | Simple rule | Two plain averages | WEFIT |
|---|---:|---:|---:|---:|
| Only the skill of picking a number | 29% (15) | 48% (9) | 67% (7) | **68%** (6) |
| The whole app, with every limit for the legs | 30% (12) | 31% (5) | **40%** (4) | 37% (3) |

Most of the gain is knowing your own breath, and two plain averages get nearly all of it. Humdum is better on a hard day (64% against 55%) and when somebody gets fitter (53% against 45%), and it can say how sure it is. In the whole app it is a little more careful and reaches the zone a little less often. [All eleven kinds of bodies, and why](STUDY.md). Run it yourself: `node tests/twin.study.mjs 60 1`.

The table is the average of three runs (`60 1`, `60 2` and `60 3`). One run alone differs by a few points.

## The science

- **Where the idea comes from.** In the *counting talk test* you count aloud on one breath, at rest and during exercise, and compare. The people in these studies were healthy, most of them young, and did steady exercise such as walking or running. In [36 adults](https://pubmed.ncbi.nlm.nih.gov/21904237/), moderate to vigorous exercise was at about 40 to 50% of the resting count, or 30 to 40% for people with long breaths.
- **What speaks against it.** In [24 adults on a treadmill](https://pmc.ncbi.nlm.nih.gov/articles/PMC6047967/) the test could not clearly tell moderate from vigorous exercise. A [later study](https://pmc.ncbi.nlm.nih.gov/articles/PMC9002174/) by the same group could tell only some steps apart. So we use it to compare you with yourself, never to name an effort level.
- **Our zone is 40 to 60% of your own rest.** The lower edge follows those studies. The upper edge, 60%, is our own choice, so that sets stay on the easy side.
- **Rest.** In [14 trained men](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4234762/) oxygen use after half squats to the limit fell back along one smooth curve: fast at first, then slower and slower. We use the same kind of curve for breath. The starting value, 75 seconds, is our guess, and your own breaths replace it.
- **What one rep costs** (5% of a breath for a squat) is our guess too. We found no study that measured it, and none with a chant, in Hindi or in Tamil.
- **A day and a moment.** Planning when and where to exercise helps a little. One [review of randomized trials in adults](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6235272/) found a small effect (0.25) when the plan was repeated. In a [trial with 192 adults](https://pubmed.ncbi.nlm.nih.gov/33405284/), about food and not exercise, tying a new habit to a daily routine worked as well as a clock time. So we offer moments, and let your own record decide.

We read these studies as summaries, not in full.

## What is not new

There are Hindi voice coaches, apps that count reps by voice, and cycling tools that check their own forecasts. [AktivTalk](https://arxiv.org/abs/2604.20302), a research app from 2026, runs the talk test on a phone. We found no app that makes voice and movement prove each rep, bets on your breath before you show it, and runs the real rule again when you ask why. We searched the web, not every store.

[Back to the README](../README.md)
