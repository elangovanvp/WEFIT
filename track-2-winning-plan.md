# Sarvam Year-End Hackathon: research and plan for Track 2, "Hit the Gym"

> **Superseded on 24 December 2026.** This plan recommends *Not Out*, whose main hooks were used by three recently placed projects. Use [executive_summary.md](executive_summary.md) and [ultimate_idea.md](ultimate_idea.md) instead. Sections 2 and 3 (rules and leaderboard) still hold.

Researched 24 Dec 2026, about 23 hours before kickoff. Items marked **[inference]** are my judgement, not something a source states.

## 1. The short version

- **Track 2 brief, in full:** "Build a fitness or health habit app." One winner, one mystery reward, no 2nd or 3rd place.
- **Scoring:** 90% judges' review, 10% leaderboard. The leaderboard is a checklist anyone can complete, so the project itself decides the winner.
- **Build this:** *Not Out* (working title). Your home workout becomes a live cricket match against last week's you, with Hindi, English or Tamil commentary on every rep. Skip a day and you plead your excuse to an AI third umpire.
- **Your real deadline is 29 Dec, 6 PM IST.** The update forms lock at 00:00 IST on 30 Dec.

## 2. Rules and facts

| Item | Detail | Source |
| --- | --- | --- |
| Dates | 25 to 30 Dec 2026, online, run on Discord | Hackathon page, Luma |
| Kickoff | 25 Dec, 00:00 IST | Luma, page countdown |
| Who | Anyone. Solo or team of up to 4 | FAQ |
| Teams | Each member registers on Luma separately and uses the same team name in updates | FAQ |
| Tracks | 8: seven resolutions plus Beta Testers. Choose one main track when you submit | Page |
| Prizes | One mystery reward per track. Each team can win one track. No value published | Page, FAQ |
| Requirement | At least one Sarvam product | FAQ |
| Submission | Details will be posted on Discord before 30 Dec. The form on the website is **not** the final submission | Page |
| Winners | Announced on Discord and by email after 30 Dec | Page |
| Help | Discord: #community-corner, #find-a-teammate | FAQ |
| Judging criteria | **Not published anywhere I could read** | |

### The deadline conflict

| Where | What it says |
| --- | --- |
| Hackathon page | "Dec 30", no time given |
| Luma | Event ends 30 Dec, **00:00 IST** |
| Page code, update and social post forms | Disabled from 30 Dec, **00:00 IST** |
| Page code, countdown | Runs to 30 Dec, 23:59 IST |

Final submissions may stay open through 30 Dec, but leaderboard updates look set to close as 29 Dec ends. Plan for the earlier time and ask on Discord.

### Other differences between sources

- The X launch post says 7 tracks. The page says 8, because Beta Testers was revealed a day later.
- An older copy of the page on vercel.app gives 5 points for feedback. The official page gives 10. Use the official page.

## 3. Leaderboard: how to get all 100 points

100 points equals 10% of your final score, so every 10 points is worth 1 percentage point.

| Points | For | What to do |
| --- | --- | --- |
| 25 | Progress | Started 5, Building 15, Shipped 25. Shipped needs the final submission in, a README with setup steps, and a working link or demo video |
| 30 | Sarvam products | 10 each, up to 3, checked in your public repo. This plan uses 4 |
| 15 | Build streak | 3 per day with a commit, up to 5 days. Commit on 25, 26, 27, 28 **and** 29 Dec |
| 20 | Social posts | 10 each, up to 2. Tag @SarvamAI and @SarvamForDevs, then add each link through the form |
| 10 | Feedback form | Once, using your registered email |

- Use the same email everywhere: Luma, the update form and the feedback form.
- Updates are reviewed by hand, usually in 30 to 60 minutes. Don't leave them to the last hour.
- The repo must be public from day one.
- The site's Studio page makes an ID card GIF and an "I'm Building" image with a "Hit the Gym" option. Handy for post 1.

## 4. What wins Sarvam events

| Event | Project | Result | The hook |
| --- | --- | --- | --- |
| Bulbul Build Challenge | Tarang FM | 1st (builder's own claim) | An AI radio station in five languages |
| Bulbul Build Challenge | Side Eye | 3rd (builder's own claim) | A focus buddy that nags you in Hinglish and hears your excuses |
| Epoch Buildathon | WireVoice | Winner | Voice help for technicians reading electrical drawings |
| Epoch Buildathon | Sadak | 2nd runner-up | A 3D voice game for learning Indian languages |
| BuildIn' Hours | Tender finder for small businesses | Top 3 | A real Indian paperwork problem |
| BuildIn' Hours | Kids' stories in Indian languages | Top 3 | |
| BuildIn' Hours | Setu | Top 3 | Communication for people who cannot speak |

**What they share [inference]:**

1. You can explain each one in a single sentence.
2. Voice is the product, not a button added to an app.
3. They borrow a format people already know. Tarang FM's README says radio is "a format anyone in India already knows".
4. They work fast. That README opens with "Try it in 10 seconds", with no login or install.
5. They have character.

**Who may judge:** the page only says "our judges". The Luma hosts are Aditya Chaudhary and Vinayak Gavariya, and a partner's write-up says Vinayak leads developer relations at Sarvam. Expect people who know the APIs well and will notice shallow use **[inference]**.

## 5. The competition

The obvious Track 2 idea is a Hindi voice coach that logs food and workouts. It is already crowded:

- **Bolo Fit:** Hindi and Hinglish meal logging, plus a camera coach that counts reps and corrects form aloud
- **Sarvam Indic Wellness Coach:** voice check-ins for food, workouts and sleep
- **FitVoice:** six AI agents for voice workout logging

Expect many entries like these. Rep counting alone won't stand out either, since plenty of apps do it.

## 6. Which idea to build

| Idea | For | Against | Verdict |
| --- | --- | --- | --- |
| **Cricket match against last week's you** | Funny, instantly clear, voice is essential, very shareable | Camera tracking must work in poor light | **Build** |
| Agent that phones you at gym time | Strong demo | Phone numbers need KYC and rental. Close to Side Eye | Keep only the excuse part |
| Voice food diary | Useful | Most crowded idea | Skip |
| Physio exercise coach from a prescription | Real need | Medical risk, hard to prove in 5 days | Skip |

**How original is it?** I found no project that turns your own workout into a cricket match. The closest is STADIUM, an ElevenLabs hackathon entry that gives walks, runs and rides live sports commentary. Yours differs through home strength exercises, cricket rules, the weekly chase, the umpire and Indian languages. If a judge raises it, say so openly.

## 7. The product: *Not Out*

> Your workout is a cricket match. You're chasing last week's you. Miss a day without a good reason, and you're out.

### How it plays

| Cricket | Workout |
| --- | --- |
| 1 run | 1 clean rep |
| A four | 10 clean reps in a row |
| A six | A personal best |
| Target | Last week's total, raised by 10% at most |
| Wicket | A planned day missed without a fair reason |
| Strategic timeout | A planned rest day. Never costs a wicket |
| Retired hurt | Pain, illness or injury. Always accepted, and the session stops |

### The three moments that win it

1. **Live commentary.** You squat, and a sports voice calls it: "And that's seven! Look at the depth!"
2. **The third umpire.** You say why you skipped yesterday. A tense pause, "Decision pending...", then OUT or NOT OUT on the big screen with the probability shown.
3. **The match report.** A shareable scorecard with a spoken highlight.

### Why each Sarvam product is needed

| Product | Job | Notes from the docs |
| --- | --- | --- |
| **Bulbul v4 Flash** | Commentary | Sports voices: `ratan_hi_sports`, `ashwin_en_sports_energetic`, `ashwin_en_sports`, `shubh_en_sports`. Umpire: `mukul_hi_suspense`. Tamil has no sports voice, so test `aravind_ta_ads` and `aravind_ta_suspense` |
| **Saaras v4** | Hears your excuse and the pre-match chat | REST takes clips up to 30 seconds. `codemix` mode suits Hinglish |
| **Sarvam Prism** | The third umpire | Returns a probability for each option. Costs ₹4 per million input tokens, output free |
| **Sarvam 105B** | Writes commentary and the match report | `sarvam-105b-conversations` is the real-time version |

**Design trap to avoid:** Prism passes a 0.9 confidence level on 68.5% of English answers but only 38.4% in Indian languages. Show the user's own words on screen, but send Prism an English version, using Saaras in `translate` mode. When it is unsure, the batter gets the benefit of the doubt.

### Technical plan

```
Phone or laptop browser
  camera -> MediaPipe pose (on device, video never uploaded)
         -> rep counter (plain code, no AI) -> match events
  mic    -> excuse clip
                 |
Small server (holds the API key, caps spending)
  events -> ready-made clip, or 105B line -> Bulbul stream -> audio
  excuse -> Saaras -> Prism -> OUT / NOT OUT
```

- **Speed:** commentary must land right after the rep. Pre-record numbers and common reactions, and play those instantly. Use live lines between sets.
- **Honest scoring:** plain code counts reps and runs. The AI only talks about them.
- **Key safety:** keep `SARVAM_API_KEY` on the server, never in the browser or the public repo.
- **Limits on the free plan, per minute:** Bulbul 150, Saaras 150, 105B 60, Prism 120.

### Cost (my estimate)

A 4-minute session has about 35 lines of 70 characters. That is roughly ₹5 with no saved clips, or under ₹2 if 70% are saved. New accounts get ₹100 of free credit, so expect about 20 to 55 sessions. Cap spending per visitor, and fall back to saved clips if credits run out. An empty balance returns error 402 and the app would go silent while judges test it.

### Built for the judge

Judges may be at a desk and unwilling to do squats **[inference]**. So add:

- **Watch a match:** a recorded session plays through the real pipeline in one tap
- **Desk mode:** seated arm raises
- No login, and sound within 10 seconds

### Safety and privacy

- No calorie, weight-loss or medical claims.
- Any mention of pain, dizziness or illness stops the session, checked by plain code as well as Prism.
- Sarvam keeps workspace data **indefinitely** until the owner sets a retention period. Set one in Settings > Workspace > Data policy, because spoken excuses can include health details.

### Evidence for your README

- 49.4% of Indian adults were not active enough in 2022, and 57% of women (Lancet Global Health).
- In a 602-person trial, competition was the most effective game design: 920 more steps a day than the control group, and the only one still clearly ahead after the game ended (STEP UP, 2019). That tested competing with other people, not with your past self.
- A 2025 review of 49 studies found that verbal encouragement generally improved performance, especially when frequent and personal.

## 8. Day-by-day plan (IST)

| Day | Build | Points |
| --- | --- | --- |
| **24 Dec** | Register on Luma, join Discord, create the API key, ask the questions in section 9, choose voices in the playground | |
| **25 Dec** | Public repo, squat counter, first live commentary line, deployed link | Send update: Started |
| **26 Dec** | Full match: runs, target, scoreboard, saved clips | Post 1. Send update: Building |
| **27 Dec** | Third umpire. Then test with 5 real people on their own phones | Commit |
| **28 Dec** | Watch a match, desk mode, Tamil, match report. **No new features after tonight** | Feedback form |
| **29 Dec** | README, demo video, final submission by 6 PM | Post 2. Send update: Shipped |
| **30 Dec** | Spare day only | |

**If you fall behind, cut in this order:** Tamil, push-ups, shareable card, desk mode. Never cut live commentary, the third umpire or "Watch a match".

### The 90-second demo video

| Time | Show |
| --- | --- |
| 0 to 10 s | Someone doing squats while a commentator goes wild. No introduction |
| 10 to 25 s | The problem: apps count, nobody cheers |
| 25 to 50 s | The chase: "12 needed to beat last week's you" |
| 50 to 70 s | The third umpire rejects a bad excuse, then accepts a real one |
| 70 to 85 s | How four Sarvam products work together, with your measured response time |
| 85 to 90 s | Link and name |

## 9. Ask on Discord today

1. Is the final deadline 30 Dec at 00:00 or 23:59 IST?
2. What are the judging criteria?
3. Do participants get credits beyond the free ₹100?
4. May we use the Beta Testers voices in a "Hit the Gym" entry?
5. Is code written before 25 Dec allowed? (I found no rule either way, so start your repo after kickoff to be safe.)

## 10. What I could not read

- **indus.sarvam.ai/developer** needs a login. I covered keys, prices, limits and models from the public docs instead. Your actual credit balance and limits are only visible there.
- **Discord** blocks outside access. Submission details, Beta Testers access and any judging criteria will be there.
- **X** showed only some replies because I was signed out.
- **Docs:** I read the pages relevant to this build in detail, not every page on the site.
- **I have not called any Sarvam API.** Voice quality, speed and the Tamil voices need testing with your key on day one.

## 11. Sources

**Hackathon:** [Official page](https://www.sarvam.ai/year-end-hackathon) · [Studio](https://www.sarvam.ai/year-end-hackathon/studio) · [Luma](https://luma.com/b6qvpfh5) · [X launch post](https://x.com/SarvamForDevs/status/2135248449931198506) · [Discord](https://discord.com/invite/5rAsykttcs) · [Feedback form](https://tally.so/r/EqK2bo)

**Docs:** [Welcome](https://docs.sarvam.ai/api/getting-started/welcome) · [Pricing](https://docs.sarvam.ai/api/getting-started/pricing) · [Rate limits](https://docs.sarvam.ai/api/getting-started/rate-limits) · [Bulbul v4 Flash guide](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/best-practices) · [Voices](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) · [Speech to text options](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/which-api-to-use) · [Prism](https://docs.sarvam.ai/api/token-factory/models/sarvam-prism) · [Decisions API](https://docs.sarvam.ai/api/token-factory/decisions-api) · [Sarvam 105B](https://docs.sarvam.ai/api/token-factory/models/sarvam-105b) · [Data retention](https://docs.sarvam.ai/api/platform/data-retention) · [Renting numbers](https://docs.sarvam.ai/voice-agents/deploy/telephony/rent-from-sarvam) · [Changelog](https://docs.sarvam.ai/changelog)

**Past winners:** [Tarang FM](https://github.com/harshbhx/tarang-fm) · [Side Eye](https://garimapahwa.xyz/) · [Sadak](https://mittalparth.dev/) · [WireVoice, via Sarvam staff on LinkedIn](https://www.linkedin.com/in/nameer-khan-2526a09b/) (seen in search results only) · [BuildIn' Hours winners](https://digitalterminal.in/tech-companies/zo-house-bengaluru-hosts-sarvam-ai-hackathon) · [Cashfree x Sarvam buildathon](https://mothi.work/blog/cashfree-sarvam-ai-buildathon-game-plan)

**Similar projects:** [Bolo Fit](https://github.com/yashchugh1/voice-fit) · [Wellness Coach](https://github.com/pdmakwana2010/sarvam-wellness-coach) · [FitVoice](https://github.com/tanishg05/FitVoice) · [STADIUM](https://hacks.elevenlabs.io/submissions/eeb80414-54f1-4c91-affd-0c45bf98d987)

**Evidence:** [Inactivity in India, The Hindu on the Lancet study](https://thehindu.com/sci-tech/health/nearly-50-indian-adults-insufficiently-physically-active-lancet-study/article68335701.ece) · [WHO India factsheet](https://cdn.who.int/media/docs/default-source/searo/pa-factsheet2024/pa-factsheet-_india2024.pdf) · [STEP UP trial](https://pubmed.ncbi.nlm.nih.gov/31498375) · [Encouragement review](https://pubmed.ncbi.nlm.nih.gov/40858277) · [MediaPipe Pose for web](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker/web_js)
