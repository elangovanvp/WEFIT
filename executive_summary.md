# Executive summary: "Hit the Gym" track

Sarvam Year-End Hackathon, 25–30 December 2026. Updated 24 December 2026.

## The decision

**Build *Hunkara*: the workout you answer.** The phone calls "Dum laga ke…", you do the rep and shout "HAISHA!". Your reply is the sensor: it counts the rep, shows your effort and shapes the next line. No watch, no camera.

- **Full idea, features and build plan:** [ultimate_idea.md](ultimate_idea.md)
- **Proof that I found no match:** [novelty_proof.md](novelty_proof.md)

**This replaces *Kitna Dum*,** which becomes the fallback. Today I found a [2009 patent](https://patents.google.com/patent/US8118712B2/en) and a [2025 patent application](https://patents.google.com/patent/WO2025159150A1/en) that already cover hearing effort in speech, so on its own it is less original than I first scored it.

## Market snapshot

- **Large and mostly unpaid:** 138M of 956M Indians aged 18–62 are active, and 85% of them pay nothing ([Deloitte and HFA, Sep 2025](https://hub.healthandfitness.org/hubfs/IndiaFitnessMarket2025.pdf)).
- **Local-language voice is taken:** Healthify has offered live voice in 14 Indian languages since [December 2025](https://techcrunch.com/2025/12/02/healthify-upgrades-its-ai-assistant-ria-with-real-time-conversation-capabilities).
- **Voice logging is taken too:** Fitzo, Sleet and FitTrek already log workouts in Hindi or Hinglish ([details](competitor_database.md#small-indian-apps-that-already-log-by-voice)).
- **People leave fast:** 3.7% of fitness app users remain at day 30 ([AppsFlyer via Spreadcast, Nov 2026](https://spreadcast.app/resources/app-retention-benchmarks)).

## Top three gaps

| Gap | Evidence | Our answer |
|---|---|---|
| Effort feedback needs a device | None of 16 apps compared clearly offers it without one | A song that tests your breath as you move |
| Voice coaches talk, but do not need your reply | No match in 58 logged searches | The reply controls the workout |
| Products feel unreliable | Redesigns 33%, bugs 29%, billing 19% of 80 recent complaints | One screen, no login, free |

## Why it can win

- Past Sarvam-linked winners ended on a **checkable change**. Here the song visibly shortens when the presenter runs out of breath.
- I found **no fitness winner** at the events I checked.
- It uses Saaras, Bulbul, Sarvam 105B and Prism, and Saaras is part of the sensor itself.

## Biggest risks

| Risk | What to do |
|---|---|
| Saaras may mishear breathless replies. **Untested** | Five tests first on 25 December, with a [switch rule](ultimate_idea.md#25-december-five-tests-before-building) at 2 PM. The fallback needs this same test, so it is not a full safety net |
| It is a lot for five days | Fixed cut order; alone, build features 1 to 4 only |
| People feel shy shouting | Soft mode, earphones, two-syllable replies |
| Health safety | Screening questions, stop words, no medical claims |

## Next three steps

1. **Today:** register the team on Luma, ask Discord for the judging criteria and closing time, and line up testers and a native speaker per language.
2. **25 December:** run the five tests before building anything else.
3. **29 December, 6 PM IST:** submit. Freeze features the night before.

**Overall confidence: Medium.** Strong on what is crowded and on novelty, unproven on the core technology.

**Details:** [past winners](past_winners_analysis.md) · [competitors](competitor_database.md) · [feature matrix](feature_matrix.md) · [reviews](voice_of_customer.md) · [strategy](strategy_frameworks.md) · [idea scoring](opportunity_scoring.md) · [fallback blueprint](build_blueprint_and_pitch.md) · [check of the uploaded PDF](pdf_deep_analysis.md)
