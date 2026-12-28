# Results and test boundaries

Run on 29 December 2026 (IST) on the code in this repository, on one Windows 11 computer. **No Sarvam key was used**, and the server reported `live: false`. No result here comes from a person exercising.

Versions: Node 24.19.0, Python 3.13.14, Playwright 1.66.1, and the Python packages pinned in `requirements.txt`.

## Results

| Check | Passed | What plays the person or the service |
|---|---|---|
| `npm test`: rules, breath twin, movement, storage, workouts | 237 of 237 | Made-up inputs |
| `python -m unittest tests.test_server` | 63 of 63 | Simulated Sarvam responses |
| `browser_check.cjs`: whole workouts in Hindi and Tamil, including quiet mode and voice alone | 7 of 7 | A hidden Chromium with a scripted voice and motion sensor |
| `recovery_check.cjs`: a phone call, a missing file, no network, a cut-off workout | 7 of 7 | Hidden Chromium |
| `safety_check.cjs`: health questions, the red page with 112, the day after pain | 6 of 6 | Hidden Chromium |
| `readiness_check.cjs`: deletion across tabs, late microphones, offline reps in both languages | 6 of 6 | Hidden Chromium with a simulated microphone |

The commands are in [Run the tests](SCIENCE.md#run-the-tests).

## Movement

`npm test` on **made-up** movements: reps of 25 cm or more were counted once and at the right time in 97.4% of cases, and slow ones in 94.8%. A shout with no movement looked like a very small movement in 9 of 300 cases.

## How the model compares

`node tests/twin.study.mjs 60 1`, then `60 2` and `60 3`, on **made-up** people. Each cell is the share of sets that ended in the breath zone, with the share that was too hard in brackets.

The rep picker alone, without the weekly limit for the legs:

| Run | Always 8 reps | Simple rule | One average | Two plain averages | WEFIT | WEFIT's range held |
|---|---:|---:|---:|---:|---:|---:|
| `60 1` | 32% (12) | 48% (9) | 54% (9) | 69% (6) | 71% (6) | 79% |
| `60 2` | 28% (19) | 46% (10) | 53% (11) | 65% (8) | 67% (7) | 80% |
| `60 3` | 28% (14) | 49% (9) | 54% (9) | 66% (6) | 67% (6) | 79% |

The whole app, with every limit:

| Run | Always 8 reps | Simple rule | One average | Two plain averages | WEFIT | WEFIT's range held |
|---|---:|---:|---:|---:|---:|---:|
| `60 1` | 32% (10) | 32% (4) | 36% (4) | 41% (3) | 39% (2) | 79% |
| `60 2` | 29% (15) | 31% (6) | 34% (6) | 40% (5) | 37% (4) | 79% |
| `60 3` | 28% (11) | 31% (4) | 33% (4) | 39% (4) | 36% (3) | 79% |

With every limit on, two plain averages were ahead of WEFIT in all three runs.

## What these results do not show

- How well Saaras hears a person who is out of breath.
- How a real phone's microphone and motion sensor behave, on Android or iPhone.
- Anything in a loud room.
- Whether the Hindi and Tamil lines read naturally to native speakers.
- Any effect on fitness, injury or health.

The separate [live Sarvam test](SARVAM.md#the-live-test) of 28 December used computer-generated speech and was not repeated here.
