# Build blueprint and pitch: *Kitna Dum*

> **Update, later on 24 December 2026:** this is now the **fallback plan**. The main pick is [*Hunkara*](ultimate_idea.md), which contains this idea as its breath ladder. Use this file only if the speech test passes but turn-taking, movement sensing or fun does not ([switch rule](ultimate_idea.md#25-december-five-tests-before-building)). Do not call the method new: a [2009 patent](https://patents.google.com/patent/US8118712B2/en) already listens for breath breaks in speech.

Checked 24 December 2026. Working name; "dum" means both breath and stamina in Hindi. I found no fitness app with this name in one search, but **trademarks were not checked**, and a native speaker should check how it lands in Tamil and Telugu.

**Nothing here has been built or tested.** No Sarvam API was called. Thresholds, costs and targets are design assumptions until you measure them.

**Short version**

- **Product:** count aloud on one breath at rest, move, count again. The drop is your effort. A voice coach says push, hold or ease off.
- **First job on 25 December:** a two-hour test of whether Saaras can hear breathless counting. It decides whether you build this or switch.
- **Demo:** a judge's own number falls live on screen.
- **Freeze features on 28 December. Submit by 6 PM IST on 29 December.**

## 1. Positioning

**Statement:** For Indians who walk or exercise without a trainer or smartwatch, who need to know if they are working hard enough, *Kitna Dum* is a voice fitness coach that turns one breath of counting into an effort score in their own language. Unlike Healthify's Ria, which talks *with* you, or WHOOP, which needs a strap, we *measure* you from your voice.

**USP:** *Your voice is the fitness band.*

**Persona (ASSUMPTION, check with real people):** Meena, 46, Madurai. Walks 30 minutes most mornings because her doctor told her to be active. Speaks Tamil, owns a basic Android phone, no watch. Her question: "Is this walk even doing anything?"

**Journey**

| Step | What happens | Time |
|---|---|---|
| Open | One link, no login. Pick a language | 10 s |
| Safety | Five yes/no questions | 20 s |
| Rest count | One comfortable breath, count aloud. This is her baseline | 15 s |
| Move | Brisk walk, stairs or marching on the spot | 60–90 s |
| Count again | Phone near the mouth or earphone mic | 10 s |
| Verdict | "You kept 52% of your breath. Good pace, hold it." | 2 s |
| Retest | Changes pace, counts again, sees the number move | 60 s |
| Next week | Same walk, higher count | Later |

## 2. How the measurement works

1. **Count.** Saaras returns words with start and end times. Code turns them into numbers and keeps the longest rising sequence.
2. **Find the breath.** The count ends at the first pause longer than about 0.5 seconds.
3. **Compare.** Effort = exercise count ÷ resting count, for the same person, language and session.
4. **Decide in code**, never in a language model:

| Share of resting count | Label shown | Coach says |
|---|---|---|
| 60% or more | Easy | Go a bit faster |
| 40–59% | Working | Hold this pace |
| Below 40% | Hard | Ease off |

These bands are my starting point, taken from [Mahmod 2018](https://www.jstage.jst.go.jp/article/jpts/30/7/30_jpts-2018-073/_pdf), where 40% effort matched about 63% of the resting count, 60% about 47% and 70% about 40%. That study also found moderate and hard effort overlap. **So never show "Zone 2", heart rate or calories.** The full [AktivTalk paper](https://arxiv.org/pdf/2604.20302) (2026) points the same way: hard effort is easy to hear, light and moderate sound alike. **Treat "ease off" as the firm call and the other two as gentle advice.**

**Two guards against bad readings**

- **Speed check:** if she counts more than 25% faster than at rest, ask her to repeat.
- **Second signal:** measure seconds of voice on the phone too. If words and seconds disagree badly, say "let's try again" instead of guessing.

## 3. MoSCoW

| Must (by 27 Dec) | Should (28 Dec) | Could | Won't |
|---|---|---|---|
| Hindi, Tamil, English | Telugu | Private family link for a few people; weekly goal with a pause | Food or set log, public leaderboard, daily streak |
| Rest count, exercise count, verdict | Progress chart on the phone | WhatsApp share card | Camera |
| Safety questions and stop words | "Why this verdict" view with timestamps | More languages | Login, payments |
| Offline fallback with saved clips | Results table from real testers | | Medical claims, heart rate |

## 4. Architecture

```mermaid
flowchart LR
    A[Phone browser: mic, 16 kHz audio] --> B[On-phone voice timer]
    A --> C[Small server: holds the API key]
    C --> D[Saaras v4 Realtime: words and times]
    D --> E[Count parser and band rules: plain code]
    B --> E
    E --> F[Saved Bulbul v4 Flash clips]
    D --> G[Prism: what did the user mean?]
    G --> H[Safety and command rules]
    H --> F
    E --> I[Screen: number, band, proof]
```

| Need | Sarvam product | Setting | Why it matters |
|---|---|---|---|
| Hear the count | **Saaras v4 Realtime** | `timestamp_granularity=word`, `endpointing=manual`, mode `transcribe` or `verbatim` | The sensor itself |
| Coach's voice | **Bulbul v4 Flash** | One persona per language; common lines saved ahead | Eyes-free guidance |
| Understand free speech | **Sarvam Prism** | Choices: pain, dizzy, stop, tired, skip, question. Send English from Saaras `translate` | Returns probabilities, so code can act cautiously |
| Weekly recap (optional) | Sarvam 105B | One sentence, given only computed numbers | Must not decide effort |

Three products are needed for the 30 leaderboard points, and each does a real job.

**Facts to know from the docs** ([Realtime guide](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-streaming), [changelog](https://docs.sarvam.ai/changelog))

- Word times arrive only on the final transcript, not on partials. With manual endpointing the app sends `speech_end` when its own timer hears the breath.
- Prism's advertised 44 ms is a [lab median](https://alphasignal.ai/news/sarvam-s-prism-turns-a-105b-open-model-into-a-44ms-decision-engine) on one GPU. Measure the real delay from your phone.
- Word times do not work in `translate` mode, so commands need a separate call or mode.
- The SDK must be 0.1.51 or later (Python) or 1.1.24 or later (JavaScript).
- The docs do not say whether spoken numbers come back as digits or words. **Handle both.**

**Data sources:** the user's own voice counts, plus published studies for the bands. No scraped or bought health data.

**Browser limit:** phones usually cut the microphone when the screen locks. Keep the screen awake with a dark display, and ask for the phone near the mouth during each count. **Do not promise "works in a locked pocket".**

### Fallbacks

| If this fails | Then |
|---|---|
| Saaras is slow or down | Use seconds of voice from the phone, labelled "timer mode" |
| Noise or wind | Ask to move the phone closer; use earphones |
| Two bad readings | Let the user tap when they run out of breath |
| Bulbul is slow | Play saved clips |
| Credits run out (error 402) | Saved clips plus timer mode |
| Venue network fails | Play the recorded demo |

### Cost (my estimate)

About one minute of speech (₹0.49) and 600 characters of voice (₹1.20) make a session cost **roughly ₹2**. The ₹100 free credit covers about 50 sessions, and saving clips stretches it. Billing round-ups are not included.

## 5. Day-by-day plan (IST)

| Day | Build | Leaderboard | Done when |
|---|---|---|---|
| **24 Dec (today)** | Register everyone on Luma. Ask the Discord questions in section 7. Line up 10 testers. No product code before kickoff | | Testers agreed |
| **25 Dec** | **Voice test first (below).** Public repo, mic capture, first live count | Commit, "Started", post 1 | Pass or switch by 2 PM |
| **26 Dec** | Count parser, breath finder, bands, Bulbul lines, safety screen | Commit, update | Full loop works in Hindi and Tamil |
| **27 Dec** | Prism commands, fallbacks, deploy. Test with 5 people | Commit, "Building" | A stranger finishes without help |
| **28 Dec** | Test with 5 more. Results table, proof view, polish. **Freeze at 8 PM** | Commit, feedback form | No crash in 10 runs |
| **29 Dec** | README, demo video, submit **by 6 PM** | Commit, post 2, "Shipped" | Links open on another phone |
| **30 Dec** | Only fixes, if Discord confirms submissions are open | | Winners follow after this |

**Who does what:** alone, drop Telugu, the chart and Prism's extra choices. With two, split speech and interface. With four, add one person for testers and evidence and one for video and posts.

### The 25 December voice test

Record 10 pairs of counts (rest, then after two minutes of stairs or marching) across Hindi, Tamil and English. Count each by ear as the truth.

| Check | Pass | If it fails |
|---|---|---|
| Median error against the ear count | 2 numbers or fewer | Try `verbatim`, then `transcribe`, then slower counting |
| Count drops after exercise | 9 of 10 pairs | The idea itself is weak: switch to Drill Sir |
| Time from last word to verdict | Under 2 seconds | Show the on-phone result first |

If only the word count fails, "timer mode" can still work, but then Saaras is no longer the sensor and the Sarvam story gets thinner. Prefer switching.

### Small user test (27–28 December)

Ten healthy adults, with consent. Each does a rest count, two minutes of easy marching, a count, two minutes of brisk marching, a count. Record the app's band and the person's own 1–10 effort rating. **Publish every result, including misses.** Call it a small check, not validation.

## 6. Safety and privacy

**Safety rules**

- Adults only. Before starting, ask about heart or lung conditions, chest pain, dizziness, pregnancy, and any advice to avoid exercise. One "yes" means no session, plus "please ask your doctor".
- Say "stop when you need a breath". Never ask anyone to strain for a last number.
- Words for pain, dizziness or stop end the session at once, through code, in every language offered. Have a native speaker check the word list.
- Allow at most four counts per session (my cautious limit).
- Show: "Wellness guide, not medical advice."

The heart exclusion matters: an [Indian review](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6309710/) (2018) found talk-test effort varies widely in heart patients.

**Privacy rules**

- Ask consent before the mic opens. No name, phone number or login.
- Do not store audio. Keep counts on the phone, with a delete button.
- Sarvam keeps workspace data **indefinitely until an Owner sets a retention period** ([docs](https://docs.sarvam.ai/api/platform/data-retention)). Set the shortest one on day one.
- Show one plain consent screen before the first count: what is recorded, why, that Sarvam processes it, and how to withdraw. India's DPDP notice rule applies [from 13 May 2027](https://oneconsent.ai/blog/dpdp-act-timeline-what-applies-now-and-from-13-may-2027), so this is good practice now. Not legal advice.

## 7. Leaderboard and posts

| Points | How |
|---|---|
| 25 | Started 25 Dec, Building 27 Dec, Shipped 29 Dec |
| 30 | Saaras, Bulbul and Prism visible in the repo |
| 15 | One real commit on each of 25, 26, 27, 28 and 29 Dec |
| 20 | Two posts tagging @SarvamAI and @SarvamForDevs, links added through the form |
| 10 | [Feedback form](https://tally.so/r/EqK2bo) with your registered email |

The leaderboard is only 10% of the final score. Never trade product quality for it.

| Post | When | Content |
|---|---|---|
| 1 | 25 Dec, evening | 20-second clip: rest count, stairs, count again. "My voice just told me I'm unfit." |
| 2 | 29 Dec, afternoon | Tester results table and the demo link. Invite people to share their number |

**Ask on Discord today**

1. What are the judging criteria?
2. What time do final submissions close, 29 or 30 December?
3. Is the demo live or a video, and how long can it be?
4. Do code or experiments made before 25 December count?

## 8. Risk register

| Risk | Chance | Harm | Plan |
|---|---|---|---|
| Breathless counting is misheard | High | High | 25 December test; second signal; switch by 2 PM |
| Someone feels unwell | Low | High | Safety screen, stop words, gentle marching only |
| Counting speed changes the score | High | Medium | Speed check and repeat |
| A judge says "not validated in Tamil" | High | Medium | Agree; show own-baseline design and tester table |
| Audio privacy concern | Medium | High | No audio stored, short retention |
| Slow reply | Medium | High | On-phone timer and saved clips |
| Noisy demo | Medium | High | Earphone mic, recorded backup |
| A rival enters the same idea | Low | Medium | Post early, show data |
| Credits run out | Medium | Medium | Save clips, cap retries |

## 9. Three-minute demo

| Time | On screen | Say |
|---|---|---|
| 0:00–0:20 | A person walking | "Half of Indian adults don't move enough. Those who walk still ask: is this enough? A watch could tell them. Most don't own one." |
| 0:20–0:45 | Judge counts in their language | "Take a breath and count aloud. That is your baseline." |
| 0:45–1:25 | 40 seconds of brisk marching | "Now move. No camera, no watch." |
| **1:25–1:50** | **Judge counts again; the number drops live** | **Stay silent. Let the number land. This is the wow moment.** |
| 1:50–2:10 | Coach speaks; tap "why" | "Every number has a timestamp. Code decides, not a chatbot." |
| 2:10–2:30 | Rest, then count again; number recovers | "The loop closes: your body changed and the app heard it." |
| 2:30–2:50 | Tester table | "Ten people. Here is where it worked and where it missed." |
| 2:50–3:00 | Link and name | "Kitna Dum. Your voice is the fitness band." |

- If the judge would rather not exercise, a teammate does it.
- If the demo is a video, film one unbroken take.
- "Half" is 49.4% in 2022 ([The Hindu on Lancet Global Health](https://thehindu.com/sci-tech/health/nearly-50-indian-adults-insufficiently-physically-active-lancet-study/article68335701.ece)). "Most don't own one" is an ASSUMPTION: find a source or cut it.

## 10. Pitch outline (six slides)

1. **Question:** "Is my walk doing anything?"
2. **Insight:** breath runs out faster as you work harder. Scientists call it the counting talk test.
3. **Live demo**
4. **How it works:** Saaras hears, code decides, Bulbul speaks, Prism listens for pain.
5. **Why we win** (below)
6. **Honest limits and next step:** a proper study in Indian languages.

### Why we win

| Competitor weakness | Our answer | Evidence | Demo moment |
|---|---|---|---|
| Effort guidance needs a device | Voice only | Google Health needs a Fitbit or Pixel Watch; WHOOP needs a strap | 0:45 |
| Voice coaches chat but do not measure | One-breath count | No match in the 16 apps I compared | 1:25 |
| AI answers feel generic | Your own baseline, with timestamps | AI quality is 7.5% of recent complaints | 1:50 |
| Paywalls and logins | Free, no login | Paywall 13.8%, billing 18.8% of recent complaints | 0:20 |

### Likely questions

| Question | Answer |
|---|---|
| Isn't Ria already doing voice in Indian languages? | Yes, it converses. We found no sign that it measures effort from speech |
| Why not log workouts by voice? | Fitzo and Sleet already do that in India. Logging records what you did; we measure how hard it was |
| Why no calories? | Even Apple Watch calorie error ranged from 9.71% to 151.66% across studies ([Jan 2026](https://nature.com/articles/s41746-025-02238-1)) |
| Is this science? | In 40 young adults the count tracked effort closely (r = −0.93). A 2018 study found it blurs moderate and hard, so we show three broad bands |
| Does it work in Tamil? | No study we found tested that. We compare you only with yourself, and here are our ten testers |
| Has anyone done this? | RunEasy does a talk test with an Apple Watch, and AktivTalk is a research prototype. We found neither in Indian languages |
| Why Sarvam? | It must hear Indian number words, time each one and reply in the same language |

**Never claim:** medical use, heart rate, calories, "validated", "first in the world", that AI coaching makes people exercise more ([Bloom](https://news.stanford.edu/stories/2026/04/ai-health-coach-mindset) did not show that), or that users asked for this in reviews.

## 11. Self-audit of the whole research pack

| File or phase | Confidence | Weakest point |
|---|---|---|
| Past winners | **Medium-High** | Festive Hacks 2nd and HackHazards 1st and 2nd not found; some placings rest on search excerpts |
| Competitor database | **Medium** | New Indian apps described by their own sites; many founding dates and funding UNVERIFIED |
| Feature matrix | **Medium** | 37% of cells have evidence; quality scores are judgement; no app was tested |
| Voice of customer | **Medium** | 5 of 10 apps reached 200 reviews; featured reviews, mostly English; one person coded them |
| Strategy | **Medium** | Many inputs are judgement; HHI not calculated |
| Idea scoring | **Medium** | I scored my own favourite; Drill Sir's novelty got one search |
| Blueprint | **Medium-Low until 25 Dec** | Nothing built, no API called, bands unproven in Indian languages |
| Uploaded PDF check | **Medium-High** | 24 claims checked, not every price and rating in its tables |

**Gaps I could not close**

- Judging criteria, prize value and exact closing time are not published where I could read them. I could not see Discord or the signed-in Indus pages.
- Some pages blocked automated reading, including parts of Reddit, LinkedIn and Product Hunt.
- Early in the work, one of my scripts used Apple's search and lookup addresses before I had read its robots.txt, which disallows them. I stopped once I had. It was used to look up app IDs, not reviews.
- Several health studies are from 2008 to 2018. They are the core papers, but they are old and small.
