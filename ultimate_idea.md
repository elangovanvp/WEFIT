# The idea: *Hunkara*, the workout you answer

Track 2, "Hit the Gym · Build a fitness or health habit app". Written 24 December 2026. Working name.

**In one line:** the phone calls a line, you do the rep and shout the reply. **Your reply is the sensor.** No watch, no camera, no tapping.

> Phone: *"Dum laga ke…"* (you go down, breathing in)
> You: ***"HAISHA!"*** (you come up, breathing out)

In Rajasthani storytelling, the listener must keep answering the teller. That answer is called the [*hunkara*](https://rajras.in/ras/pre/rajasthan/art-culture/language-and-literature). India's rowers and labourers did the same with work songs: one voice calls, the crew answers, and the answer times the pull. We turn that into a workout that listens.

## Verdict

| Your demand | Honest answer |
|---|---|
| Not built by others | **No match found** in 58 logged searches, 14 GitHub queries and 254 public Sarvam projects. Some single parts do exist, and I list them. Proof and limits: [novelty_proof.md](novelty_proof.md) |
| At least 5 innovative features | Six, plus one stretch |
| Value to the user | Each feature solves a named problem (table below) |
| Complex | Three clocks (voice, movement, music) must agree while the song rewrites itself |
| Feasible | Yes for two or more builders, **if** the 25 December tests pass. Alone, build features 1 to 4 only |
| Uses Sarvam | Four products, each doing a job the app cannot work without or clearly benefits from |
| Obeys the rules | Checked again on 24 December ([checklist](#guideline-check)) |

**Confidence: Medium.** High that generic ideas are taken. Medium-High on novelty. Medium-Low on the build until Saaras is tested on a breathless person.

## Who it is for

People who exercise at home without a trainer, watch or gym. 49.4% of Indian adults were not active enough in 2022, 57% of women ([The Hindu on Lancet Global Health](https://thehindu.com/sci-tech/health/nearly-50-indian-adults-insufficiently-physically-active-lancet-study/article68335701.ece), 2024). Only 3.7% of fitness app users are still there at day 30 ([AppsFlyer via Spreadcast](https://spreadcast.app/resources/app-retention-benchmarks), Nov 2026).

**How you hold it:** phone in both hands at the chest, or in a pocket with earphones. The microphone sits near your mouth and the motion sensor moves with your body.
**Works for:** squats, sit-to-stand from a chair, lunges, marching, stairs, calf raises. **Not for:** push-ups or planks.

## The six features

| # | Feature | The user's problem | What they get |
|---|---|---|---|
| 1 | **Do Gawah** (two witnesses) | Apps miscount, or need a camera or watch | A rep counts only when your **voice and your body agree** |
| 2 | **Saans Seedhi** (breath ladder) | "Am I working hard enough?" | The song itself tests your breath, with no test screen |
| 3 | **Zinda Caller** (living caller) | Fixed plans are too hard or too easy | The song gets shorter, slower or longer as you tire or recover |
| 4 | **Khamoshi Guard** (silence guard) | Exercising alone, nobody notices if you stop | Silence or "ruko" stops the session and asks what happened |
| 5 | **Toli** (your crew) | Solo workouts are lonely | Last week's you, and friends who agreed, answer beside you |
| 6 | **Gaatha** (your ballad) | Boredom, and nothing to show for effort | A new verse each session, growing into your own ballad |

### 1. Do Gawah: two witnesses for every rep

- **How:** the phone marks when your voice starts and when your body rises. If both land in the same answer window, the rep counts. One without the other does not.
- **Extra value:** answering aloud on the way up means air is flowing out, so you are not holding your breath (INFERENCE).
- **Sarvam:** Saaras confirms you said the right line. The beat itself is timed on the phone, because a network trip is too slow.
- **Closest match:** [Voice Set & Rep Counter](https://apps.apple.com/us/app/voice-set-rep-counter/id6826787054) counts by voice alone, so saying it without moving still counts.

### 2. Saans Seedhi: the lyric is the dose

- **How:** most replies are two or three syllables. Every few rounds the reply grows: 4, 6, 8, 12, then 16 syllables. The longest line you finish in one breath, compared with **your own** resting best, shows how hard you are working.
- **Starting bands (ASSUMPTION, tune with testers):** 60% or more is easy, 40–59% is working, below 40% is hard.
- **Sarvam:** Saaras returns the words with times, so the app sees where the breath broke.
- **Science:** counting on one breath tracked effort in 40 young adults, r = −0.93 ([Norman 2008](https://journals.lww.com/jcrjournal/fulltext/2008/05000/Validity_of_the_Counting_Talk_Test_in_Comparison.8.aspx)). Against it: a 2018 study found moderate and hard effort blur ([Mahmod](https://www.jstage.jst.go.jp/article/jpts/30/7/30_jpts-2018-073/_pdf)). So we show three broad bands and never a heart rate.
- **Closest match:** a [2009 patent](https://patents.google.com/patent/US8118712B2/en) listens for breaks when you repeat a prompt. It does not use line length as the control dial.

### 3. Zinda Caller: the song that trains you back

- **How:** a controller reads your last three answers and picks the next line: length, speed, rest or stop. **Rest ends when you can answer the long line, not when a timer rings.**
- **Hard part:** no waiting. Short, medium and long versions of each call are made in advance, and the phone chooses between them instantly.
- **Sarvam:** Bulbul v4 Flash is the caller, with `pace` set per version.
- **Science:** choosing your own rest was about as good as fixed rest across 16 studies and 281 people, with a possible small advantage ([PLoS One 2026](https://doi.org/10.1371/journal.pone.0354594)).
- **Closest match:** [Flaims](https://www.flaims.fit/) reacts to heart rate from an Apple Watch. It talks at you and does not need your reply.

### 4. Khamoshi Guard: silence means something

- **How:** the app always knows what you should say next. So a missing answer, or words like "ruko", "dard" or "chakkar", is a clear signal. It stops at once and asks. No wake word needed.
- **Sarvam:** plain code catches the key words first. Prism sorts anything else into pain, tired, distracted or question.
- **Honest limit:** it is a pause button that listens. It is **not** a medical alarm and it cannot call for help.
- **Closest match:** general check-in timers for people who are alone. I found none tied to an expected spoken answer in a workout.

### 5. Toli: a crew made of real voices

- **How:** your answers from past sessions play back with you, on the beat. Friends can add theirs, by invitation only. The crew lands about 0.6 seconds after you, like a crowd echo.
- **Privacy built in:** a clip is saved only if Saaras finds **nothing but the expected line** in it. Stray talk is thrown away.
- **Science:** rowers who trained in sync had a bigger rise in pain threshold than when training alone ([Cohen 2010](https://pubmed.ncbi.nlm.nih.gov/19755532/)). That was a live crew. A recorded one is untested (INFERENCE).
- **Closest match:** [Stackapella](https://stackapella.com/courses/sea-shanties-and-work-songs) stacks your own voice in sea shanties, for singing practice.

### 6. Gaatha: the habit is a poem

- **How:** Sarvam 105B writes a fresh verse from your day, such as the stairs you climbed or the rung you reached. Code checks that every line has the right number of syllables and safe words. Each finished session adds a couplet to your ballad, and you can share it.
- **Habit rule:** a weekly goal with a rest pass. A missed day never deletes anything.
- **Science:** 121 inactive students given more variety stuck to exercise better over six weeks, a small effect ([Sylvester 2016](https://link.springer.com/article/10.1007/s10865-015-9688-4)).
- **Closest match:** AI workout songs. They play to you; none I found is written to be **answered** or fitted to your breath.

### Stretch: Ek Saath (all together)

One phone, a whole family, and a score for how tightly they answer together. Bench test: it separates tight from loose groups well, but not fine differences. **Cut this first.**

## Why it is hard to copy

1. **Everything depends on the reply.** Remove the reply and all six features stop working. A rival with a talking coach cannot add this as a button.
2. **The lyrics are engineered.** Every line needs a known syllable count, in each language, that a tired person can shout.
3. **Three clocks must agree** on an ordinary phone: speaker, microphone and motion.
4. **Regional chants, not translations.** Tamil fishermen cried "yelelo" to pull ([The Hindu, 2014](https://www.thehindu.com/features/metroplus/rhyme-of-the-ancient-mariner/article6730655.ece)). Kerala's boat crews answer a lead singer ([Nehru Trophy, official site](https://nehrutrophy.nic.in/pages-en-IN/boat-races.php)).

This does not stop a strong team that sees it early. **In public posts, show the experience, not the mechanism, until 29 December.**

## How it works

```mermaid
flowchart LR
    V[Sarvam 105B writes verses] --> C[Code checks syllables and safety]
    C --> B[Bulbul v4 Flash: short, medium, long calls saved ahead]
    B --> P[Phone plays the call]
    P --> U((You move and answer))
    U --> M[On-phone voice timer]
    U --> A[Motion sensor]
    M --> R[Do Gawah: rep or no rep]
    A --> R
    U --> S[Saaras v4 Realtime: words and times]
    S --> L[Breath ladder]
    S --> G[Guard: code, then Prism]
    R --> K[Controller on the phone]
    L --> K
    G --> K
    K --> P
```

| Sarvam product | Job | Key setting |
|---|---|---|
| **Saaras v4 Realtime** | Hears the reply, times each word | [`keyterms`](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/keyterms.md) loaded with the expected line; word times; manual endpointing |
| **Bulbul v4 Flash** | The caller | `pace`, one regional voice per language |
| **Sarvam 105B** | Writes verses and couplets | Fed only facts from code; never decides effort |
| **Sarvam Prism** | Sorts off-script words | Used only after the key-word check |

**A trap to avoid:** telling Saaras what to expect may make it "hear" the line when you only grunted. So the phone's own voice timer must agree before the ladder moves.

**Cost (my estimate):** ₹3 to ₹9 for an 8-minute session. The ₹100 free credit covers roughly 12 to 38 sessions, so save the calls and reuse them.

## What I tested today

These were throwaway bench tests with **computer voices, not breathless people**. No Sarvam API was called because I have no key.

| Question | Result | Meaning |
|---|---|---|
| Can the phone time an answer? | Typical error 80 ms in quiet, 100 ms with a fan or drum | Good enough for the beat |
| In a loud gym? | **Failed.** 86 of 120 answers missed | Home first. Show a "too noisy" message |
| Can it tell line lengths apart? | Correlation 0.96 with true syllables; broken lines within 2 syllables in 36 of 36 | The ladder works on clean audio |
| Does the recorded crew confuse it? | At 0.25 s behind you: only 6 of 24 answers caught. At 0.6 s: 24 of 24, no false ones. I tuned the detector on these same clips | Keep the crew 0.6 s behind |
| Does adapting beat a fixed pace? | In simulation, time in the right effort: 42% fixed, 86% adaptive with 15% sensor error | Worth building. Use the middle value of the last three answers |
| Can code count syllables? | 35 of 35 lines after fixing one rule and four of my own labels, then 28 of 30 new Hindi words | Usable, with a native speaker's check |

**Still untested:** Saaras on real breathless speech, Bulbul's chanting quality, whether 105B can hit syllable counts, movement sensing on a real phone, and iPhone behaviour with speaker and microphone together.

Outside evidence is mixed. After exercise, word errors rose from 21.3% to 22.6% for Whisper Large v3, but from 10.6% to 18.0% for Wav2Vec2 Large ([arXiv, Mar 2026](https://arxiv.org/abs/2603.27508)). The authors say it depends heavily on the model, and Saaras was not in the study. **So test A matters most.**

## 25 December: five tests before building

| Test | Pass | If it fails |
|---|---|---|
| **A.** 40 breathless answers through Saaras, two languages | 36 of 40 lines recognised | Use the phone's voice timer for the ladder; keep Saaras for words and the guard |
| **B.** Speaker and microphone in turns on Android Chrome | 38 of 40 answers caught, none from the speaker | Require earphones |
| **C.** 30 squats with voice and movement | Count within 1 | Loosen the window, then voice only |
| **D.** 40 lines from 105B | Half have the right length within three tries | Use a hand-checked bank of 60 lines |
| **E.** Three people try three minutes | Two ask for another round | **The idea is not fun. Switch** |

**Switch rule, 2 PM.** Try the fix in the table first. "Fails" means it still fails after that.

- **B, C or E fails, but A passes:** build [*Kitna Dum*](build_blueprint_and_pitch.md). It is feature 2 on its own, needs neither turn-taking nor movement sensing, and its full plan is already written.
- **Only A fails:** stay with *Hunkara* and let the phone's voice timer run the ladder. **Do not switch to *Kitna Dum***, because it needs the same speech test.
- **A fails and so does B or E:** switch to [*Drill Sir*](opportunity_scoring.md#top-three), the second fallback. It has only a one-line plan so far.

## Build plan (IST)

| Day | Build | Leaderboard |
|---|---|---|
| **24 Dec** | Register on Luma, ask Discord about judging and closing time, find testers and one native speaker per language. No product code | |
| **25 Dec** | Tests A to E, then a first call-and-answer loop in Hindi | "Started", post 1 |
| **26 Dec** | Do Gawah, breath ladder, saved calls in three lengths | Commit, update |
| **27 Dec** | Controller, rest by readiness, silence guard. Five testers | "Building" |
| **28 Dec** | Verses and ballad, your own past voice as crew, Tamil. **Freeze at 8 PM** | Commit, feedback form |
| **29 Dec** | README, video, **submit by 6 PM** | "Shipped", post 2 |

**Cut in this order if late:** Ek Saath → friends in the Toli → third language → daily new verses (use the bank) → Toli. **Never cut 1 to 4.**

| Team | Scope |
|---|---|
| 1 person | Features 1 to 4, Hindi only, verse bank |
| 2 people | Features 1 to 4 and 6, two languages. Split audio and app |
| 3–4 people | All six, three languages. One person owns lyrics, testers and video |

## Three-minute demo

| Time | What happens |
|---|---|
| 0:00 | "This phone has no watch and no camera on. It only needs your answer." |
| 0:15 | Judge answers "Haisha!" sitting down. It responds within the first ten seconds |
| 0:35 | Presenter squats. Reps climb. **Then says "Haisha" without moving: no rep** |
| 1:05 | Lines grow. The presenter runs out of breath mid-line. **The song shortens itself. The wow moment** |
| 1:40 | Presenter goes silent. The caller stops: "Sab theek?" |
| 2:00 | Rest. The call comes back only when the long line is answered |
| 2:20 | The crew joins in: last session's voice |
| 2:35 | Today's couplet is added to the ballad |
| 2:50 | "The phone calls. You answer. Your answer is the wearable." |

Record a backup video in one unbroken take. Include a chair version, so a judge never has to squat.

## Safety and privacy

- Adults only, light to moderate effort. Ask about heart, lung, pregnancy, dizziness and chest pain first. One "yes" means no session.
- **Never score loudness.** It invites shouting, cheating and angry neighbours. A soft voice works the same.
- Keep replies short in hard sets. Talking while exercising makes people feel **more** breathless ([Baker 2008](https://pubs.asha.org/doi/full/10.1044/1092-4388%282008/06-0223%29)).
- No heart rate, calories or medical claims. Show "Wellness guide, not medical advice."
- Raw audio is not kept. Crew clips are opt-in and deletable. Set Sarvam's retention period on day one, because [data stays until you do](https://docs.sarvam.ai/api/platform/data-retention).
- No religious or political slogans in any verse.

## Guideline check

Official pages re-read on 24 December 2026: [hackathon page](https://www.sarvam.ai/year-end-hackathon), [Luma](https://luma.com/b6qvpfh5), [docs](https://docs.sarvam.ai), [launch post](https://x.com/SarvamForDevs/status/2135248449931198506).

| Rule | Status |
|---|---|
| Solo or up to 4 people | Fits both |
| One main track | "Hit the Gym": workout plus a weekly habit |
| At least one Sarvam product | Four |
| Judges' review 90%, leaderboard 10% | Product quality comes first |
| Leaderboard counts three products, five days, two tagged posts, one feedback form | All in the plan |
| "Shipped" needs a README with setup steps and a working link or demo video | 29 December |
| Forms close from 30 December, 00:00 IST | Submit 29 December, 6 PM |
| Code written before kickoff | **No rule found.** We write none, to be safe |
| Judging criteria | **Not published.** Ask on Discord |
| [Developer page](https://indus.sarvam.ai/developer) | Needs a login, so I could not read it |

## Score against the other ideas

Same six criteria as [opportunity_scoring.md](opportunity_scoring.md). **All scores are my judgement.**

| Idea | Sarvam fit | Feasible | Wow | India | Different | Unlike winners | Total |
|---|---|---|---|---|---|---|---|
| **Hunkara** | 5 | 3 | 5 | 5 | 5 | 5 | **4.60** |
| Kitna Dum, first score | 5 | 4 | 5 | 4 | 5 | 5 | 4.65 |
| **Kitna Dum, corrected** | 5 | 4 | 5 | 4 | 3 | 5 | **4.35** |
| Drill Sir | 4 | 3 | 4 | 4 | 4 | 4 | 3.80 |

*Kitna Dum* drops because today I found two patent documents that already cover hearing effort in speech. **The lead is small, and it depends on the build going well.** If *Hunkara* turned out harder (2), less exciting (4) and less different (4) than I think, it would score 4.05 and lose.

## Main risks

| Risk | Chance | Plan |
|---|---|---|
| Saaras mishears breathless replies | Medium | Test A; short known lines; phone timer as second witness |
| Bulbul sounds flat, not like a chant | Medium | Try several voices on day one; add a drum loop; it is speech, not singing |
| People feel shy shouting | High | Soft mode, earphones, two-syllable replies |
| Phone speaker leaks into the microphone | Medium | Turn-taking, echo cancelling, earphones |
| Too much for five days | High | Cut order above; *Kitna Dum* if test A passed |
| Someone posts the same idea | Low | Keep the mechanism quiet; search again on 27 December |

**Name:** *Hunkara* fits the mechanism and I found no fitness app using it, but a small [web company](https://compfilings.com/company/HUNKARA-TECH-SOLUTION-PRIVATE-LIMITED-U62011UT2025PTC020206) has the name. The similar word *hunkar* means a war cry and [named a BJP rally in 2013](https://economictimes.indiatimes.com/news/politics-and-nation/bjp-hunkar-rally-narendra-modi-takes-potshots-at-nitish-kumar-charges-him-with-betrayal/articleshow/24776358.cms), so ask native speakers before you fix the name. "Haisha" is taken by an [AI photo app](https://haisha.studio/terms). Trademarks were not checked.
