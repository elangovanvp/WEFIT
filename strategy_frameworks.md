# Strategy frameworks

Checked 24 December 2026. Evidence sits in [competitor_database.md](competitor_database.md), [feature_matrix.md](feature_matrix.md) and [voice_of_customer.md](voice_of_customer.md). **Everything here is INFERENCE unless marked FACT**, and the scores are my judgement.

**Short version**

- The market is crowded on content, food logging and AI chat. Voice in Indian languages is now contested too.
- The clearest whitespace is **knowing how hard you are working, with no watch and no camera, in your own language**.
- Healthify is the strongest proven rival. Any idea that sounds like "Ria, but on Sarvam" loses.

## 1. SWOT: five rivals that matter most

I used the top four from the weighted scoring, plus Google Health in place of Samsung Health because it has a real AI coach that guides effort.

| Rival | Strengths | Weaknesses | Opportunity for us | Threat to us |
|---|---|---|---|---|
| **Healthify** | 1Cr+ installs; live voice in 14 Indian languages (FACT) | Coach churn, sales pressure, support complaints; app text in English | Free, no sales call, no login | Could add a talk test quickly |
| **Fiitmit** | Broad features, 16 languages, commitment lock | 100+ installs, no ratings yet; untested claims | Do one thing that visibly works | Same user, same platform |
| **PEAKD!** | Voice in ten languages, both stores | From ₹199 a week; camera and GPS dependent | Works from a pocket, free | Closest in tone and language |
| **SuperLiving** | 10L+ installs, 4.77 rating, ₹199 a month, $7M raised (FACT) | Hindi and English only; general wellness | South Indian languages, live effort | Funded, aimed at Tier 2 and 3 |
| **Google Health** | Gemini coach, 10Cr+ installs | Needs a Fitbit or Pixel Watch (FACT); redesign and sync anger | "No watch needed" | Could use the phone microphone later |

## 2. Porter's Five Forces

| Force | Level | Why |
|---|---|---|
| Rivalry | **High** | 24 players logged; several launched in India this year |
| New entrants | **High** | Speech and language APIs make a voice coach a weekend build |
| Substitutes | **High** | YouTube is free; 85% of active Indians aged 18–62 pay nothing (Deloitte and HFA, FACT) |
| Buyer power | **High** | Free options, easy switching, 3.7% of users left at day 30 |
| Supplier power | **Medium** | Speech depends on one vendor here; the count logic can stay on the phone |

**So what:** do not pitch market capture. Pitch a new, checkable mechanism with a clear user.

**HHI not calculated.** It needs market shares. I found none for this category, and install bands are too coarse to stand in for them.

## 3. Jobs to be done

| When | I want to | So I can | Today's workaround |
|---|---|---|---|
| I start walking for my health | know if I am walking hard enough | stop wasting the effort | Guess, or buy a watch |
| I am out of breath with the phone in my pocket | be told what to do next | avoid stopping to look at a screen | Ignore the app |
| I have done this for two weeks | see that I am fitter | keep going | Bathroom scale |
| My parent will not use an English app | give them something that talks like us | stop worrying | Call and nag |

## 4. Opportunity score

Formula from your kit: importance + max(importance − satisfaction, 0). Both inputs are my 1–10 estimates from the reviews and the matrix, so read the order, not the decimals.

| Need | Importance | Satisfaction today | Score |
|---|---|---|---|
| Know my effort without a device | 8 | 2 | **14** |
| See progress in the first session | 9 | 4 | **14** |
| An app that simply works | 9 | 5 | **13** |
| Not be charged by surprise | 8 | 4 | **12** |
| Use it with the phone in my pocket | 7 | 3 | **11** |
| Coach that speaks my language | 7 | 5 | **9** |
| Accurate Indian food log | 7 | 5 | **9** |
| Plan that adapts | 7 | 6 | **8** |
| Correct my form | 6 | 5 | **7** |

## 5. Kano

| Type | Features | What to do in five days |
|---|---|---|
| Must-have | Works first time, clear safety notice, stops when told | Build and test first |
| Performance | Accurate count, fast reply, more languages | Improve daily and publish the numbers |
| Delighter | Your own breath becomes the score | This is the demo |
| Indifferent | Avatars, badges, long plans | Skip |
| Reverse | Login walls, pushy upsell, daily pop-ups | Never add |

## 6. Perceptual map

**Horizontal:** what the product needs from you, from a watch or camera (0) to only a voice (10). **Vertical:** how much live effort feedback it gives, from none (0) to continuous (10). Positions are my estimates.

```mermaid
quadrantChart
    title Live effort feedback vs. gear needed
    x-axis Needs watch or camera --> Needs only a voice
    y-axis No effort feedback --> Live effort feedback
    quadrant-1 Whitespace
    quadrant-2 Device coaches
    quadrant-3 Content and logs
    quadrant-4 Voice coaches
    WHOOP: [0.08, 0.88]
    Google Health: [0.15, 0.80]
    Fiitmit: [0.25, 0.42]
    PEAKD: [0.40, 0.35]
    Freeletics: [0.45, 0.20]
    Healthify Ria: [0.72, 0.15]
    SuperLiving: [0.75, 0.10]
    RS Buildland: [0.85, 0.12]
    Our target: [0.90, 0.75]
```

| Product | Voice only (0–10) | Effort feedback (0–10) |
|---|---|---|
| WHOOP | 1 | 9 |
| Google Health | 1.5 | 8 |
| Fiitmit | 2.5 | 4 |
| PEAKD! | 4 | 3.5 |
| Freeletics | 4.5 | 2 |
| Healthify Ria | 7 | 1.5 |
| SuperLiving | 7.5 | 1 |
| RS Buildland | 8.5 | 1 |
| **Top right: no Indian product found** | | |

RunEasy gives effort feedback from speech but needs an Apple Watch, so it sits top left. AktivTalk belongs top right, but it is a research prototype.

## 7. ERRC grid

| Eliminate | Reduce |
|---|---|
| Login, food log, camera, wearable | Screen time, number of exercises, length of coach talk |

| Raise | Create |
|---|---|
| Speed of first result, regional languages, honesty about limits | Breath count as the effort score; same-language personal baseline; retest loop |

## 8. Weighted scoring of competitors

**Weights** (from your kit): features 30%, user experience 20%, AI 20%, price 15%, regional fit 15%. Each criterion runs 0–5.

| Criterion | How it was scored |
|---|---|
| Features | Points from the matrix (Yes 1, Part 0.5), scaled so the widest app is 5. The eight players outside the matrix are judged |
| User experience | Play rating rescaled so 3.0 is 0 and 5.0 is 5. Players without ratings get a neutral 2.5; YouTube and trainers are judged at 3.5 |
| AI, price, regional | Judged. Price: free is 5, up to ₹200 a month is 4, down to 0 for costly or hardware-tied |

Riyuni is left out because it has not launched.

| Rank | Player | Features | UX | AI | Price | Regional | **Total** | Rank range at ±20% |
|---|---|---|---|---|---|---|---|---|
| 1 | Fiitmit | 5 | 2.5 | 4 | 4 | 4 | **4.00** | 1–1 |
| 2 | Healthify | 3.1 | 3.5 | 5 | 3 | 4 | **3.68** | 2–2 |
| 3 | PEAKD! | 3.4 | 2.5 | 4 | 2 | 5 | **3.37** | 3–3 |
| 4 | SuperLiving | 2.4 | 4.4 | 3 | 4 | 3 | **3.25** | 4–4 |
| 5 | Samsung Health | 3 | 2.5 | 2 | 5 | 2 | **2.85** | 5–5 |
| 6 | RS Buildland | 2.8 | 2.5 | 0 | 4 | 5 | **2.69** | 6–7 |
| 7 | Google Health | 2.6 | 3.2 | 4 | 2 | 1 | **2.67** | 6–8 |
| 8 | YouTube trainers | 1.5 | 3.5 | 0 | 5 | 5 | **2.65** | 6–8 |
| 9 | WHOOP | 2.5 | 4.6 | 4 | 0 | 0 | **2.47** | 9–10 |
| 10 | Aarohi | 1.5 | 2.5 | 3 | 3 | 3 | **2.45** | 9–10 |
| 11 | Strava | 1.7 | 4.1 | 2 | 4 | 0 | **2.33** | 11–12 |
| 12 | MyFitnessPal | 1.6 | 3.9 | 3 | 3 | 0 | **2.31** | 11–13 |
| 13 | Zing AI | 1.7 | 3.9 | 4 | 1 | 0 | **2.24** | 13–15 |
| 14 | Local trainer | 2.5 | 3.5 | 0 | 0 | 5 | **2.20** | 11–15 |
| 15 | StepSetGo | 2 | 3.9 | 0 | 5 | 0 | **2.13** | 13–16 |
| 16 | Fitelo | 1.4 | 3.5 | 1 | 4 | 1 | **2.07** | 16–17 |
| 17 | Freeletics | 1.6 | 3.2 | 3 | 2 | 0 | **2.02** | 15–19 |
| 18 | Cal AI | 0.8 | 3.5 | 3 | 2 | 1 | **1.99** | 17–21 |
| 19 | Nike Training Club | 2 | 3.1 | 0 | 5 | 0 | **1.97** | 17–21 |
| 20 | FITTR | 1.7 | 3.2 | 1 | 3 | 1 | **1.95** | 18–21 |
| 21 | cult.fit | 1.5 | 4.1 | 1 | 2 | 1 | **1.92** | 20–21 |
| 22 | Home Workout | 0.9 | 4.7 | 0 | 4 | 0 | **1.81** | 22–23 |
| 23 | Ultrahuman | 2.5 | 3.2 | 2 | 0 | 0 | **1.79** | 22–23 |

**Sensitivity:** I moved each weight up and down by 20%, one at a time (10 runs). The top five never changed order. Ranks lower down move by up to four places.

**Read this with care.** Fiitmit comes first because its website lists the most features. It has about 100 installs and no ratings, so its rank shows *breadth of claims*, not success. Healthify leads among products with proven use. The method also favours India-focused apps, because regional fit and Indian features carry weight.

## 9. Insights

| Observation | Evidence | Implication | Action |
|---|---|---|---|
| New Indian apps copy each other's list | Fiitmit, PEAKD! and Riyuni share camera, voice, food and streaks | A sixth copy is invisible | Do one new thing |
| Logging by voice is taken in India too | Fitzo, Sleet, KURO and FitTrek ([list](competitor_database.md#small-indian-apps-that-already-log-by-voice)) | Voice as a keyboard is no longer new | Use voice to measure, not to type |
| Effort guidance is tied to hardware | WHOOP and Google Health need a device | People without a watch are unserved | Turn the microphone into the sensor |
| Most active Indians pay nothing | 85% unpaid (Deloitte and HFA) | A price pitch is weak | Stay free; mention employers or insurers only if asked |
| Rivals could copy the feature | Healthify has the voice stack | Novelty will not last | Win on the demo and published test data |

## Confidence: Medium

Rankings are stable, but many inputs are judgement and website claims.
