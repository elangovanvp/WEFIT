# Voice of customer: what users praise and complain about

Reviews collected 23–24 December 2026 from public Google Play and Apple App Store pages, plus public Reddit threads.

**Short version**

- **Recent anger is about broken trust in the product:** redesigns (33%), bugs (29%), billing (19%), then sync and paywalls (14% each). That is from 80 recent negative reviews I read and coded by hand.
- **People stay for results, ease and humans:** results and ease of use (20% each), then human coaches (16%), in 50 recent positive reviews.
- **Language barriers are not a top complaint in store reviews.** I looked for them and found 11 mentions in 540 negative reviews, mostly from 2016 to 2022. People an English app shut out rarely leave a review, so this is weak evidence either way. Do not claim "users are demanding this" in the pitch.
- **For the build:** no login, no paywall, one screen, and a result people can see in two minutes.

## 1. Data and limits

| App | Reviews read by script | Met the 200 target? |
|---|---|---|
| Home Workout | 288 | Yes |
| Strava | 219 | Yes |
| MyFitnessPal | 210 | Yes |
| Healthify | 206 | Yes |
| Google Health (Fitbit) | 200 | Yes |
| Freeletics | 164 | No |
| Cal AI | 145 | No |
| FITTR | 117 | No |
| Fitelo | 117 | No |
| cult.fit | 86 | No |
| **Total** | **1,752 unique** (743 Play, 1,009 Apple) | 5 of 10 |

540 are negative (1–2 stars), 153 are 3 stars and 1,059 are positive.

- **Why some fall short:** your kit says to respect robots.txt. The bulk review feeds are disallowed there, so I used only the reviews shown on ordinary store pages, across several countries.
- **Not random:** stores choose which reviews to feature. The shares below describe this sample, not all users.
- **Mostly English**, and only from people who installed the app.

## 2. Two ways of counting, and why they disagree

| Theme | Keyword match, all 540 negatives | Hand-coded, 80 recent negatives (95% range) |
|---|---|---|
| Redesign or removed features | 26.1% | **32.5%** (23–43) |
| Bugs, crashes, login | 33.0% | **28.8%** (20–39) |
| Billing, refunds, mis-selling | 23.1% | **18.8%** (12–29) |
| Paywall, price, upsell | 43.0% | **13.8%** (8–23) |
| Sync and tracker accuracy | 22.2% | **13.8%** (8–23) |
| Customer support | 17.6% | **12.5%** (7–22) |
| AI quality | 9.6% | **7.5%** (3–15) |
| Human coach problems | 9.6% | **7.5%** (3–15) |
| Generic or limited plan | 10.4% | **5.0%** (2–12) |
| Food data | 9.1% | **3.8%** (1–10) |
| Motivation loss | 9.1% | **2.5%** (1–9) |
| Language barrier | 2.0% | 0 of 80 |
| Indian food | 0.2% | 0 of 80 |

**Trust the hand-coded column for size.** The keyword column counts any mention: someone who says "I paid for Premium" while complaining about a bug is counted under paywall. When I spot-checked 10 keyword matches per theme, about 5 in 10 were right for paywall, bugs and generic plans, 9 to 10 for billing, and only 2 for motivation.

The hand-coded sample was drawn at random (fixed seed) from 324 negative reviews dated 2025–26, and a review can have two or three codes. One reader coded it, and Cal AI, MyFitnessPal and Google Health make up 53 of the 80.

## 3. Sentiment by aspect

Share of each group that mentions the aspect, by keyword match. Use it for direction, not size.

| Aspect | In negatives | In positives | Leans |
|---|---|---|---|
| Price and paywall | 43.0% | 13.8% | Negative |
| Support | 17.6% | 9.1% | Negative |
| Sync and tracking | 22.2% | 14.5% | Negative |
| Human coach | 9.6% | 18.8% | Positive |
| Motivation, streaks, habit | 9.1% | 18.6% | Positive |

**Topic clusters** (NMF on TF-IDF, negative reviews): food and AI logging; support and refunds; the Fitbit to Google Health move; watch sync; free features now paid; updates that broke things; cancelling subscriptions; wasted time.

## 4. Top 10 pain points

Quotes are **paraphrased**. Each links to the app's store page; the storefront and date identify the review.

| # | Pain | Paraphrased example | Source |
|---|---|---|---|
| 1 | Redesigns that slow daily use | A user of over ten years says simple logging now takes more taps | [MyFitnessPal](https://play.google.com/store/apps/details?id=com.myfitnesspal.android), Play, Apr 2026 |
| 2 | Bugs that lose a workout | Finishes a run and can never press save | [Strava](https://play.google.com/store/apps/details?id=com.strava), Play India, Apr 2026 |
| 3 | Billing surprises | A "free week" turned into a full annual charge | [Cal AI](https://apps.apple.com/ae/app/id6480417616), Apple UAE, Oct 2026 |
| 4 | Paywall after commitment | Did seven straight days, then stage two asked for money and motivation died | [Home Workout](https://apps.apple.com/za/app/id1313192037), Apple South Africa, 6 Sep 2026 |
| 5 | Watch will not sync | Says it synced, but no data shows | [Google Health](https://play.google.com/store/apps/details?id=com.fitbit.FitbitMobile), Play India, Sep 2026 |
| 6 | Support that loops | Same questions for ten days, no fix | [Healthify](https://play.google.com/store/apps/details?id=com.healthifyme.basic), Play India, Nov 2026 |
| 7 | AI that is wrong or generic | Photo logging guessed 800 g for six cherry tomatoes | [Cal AI](https://apps.apple.com/gb/app/id6480417616), Apple UK, Sep 2026 |
| 8 | Coach churn and sales pressure | Five coach changes in about a year | [Healthify](https://play.google.com/store/apps/details?id=com.healthifyme.basic), Play India, 2 Dec 2026 |
| 9 | Plans that do not adapt | Plan ignored a shoulder injury | [Freeletics](https://apps.apple.com/au/app/id654810212), Apple Australia, Jan 2025 (**stale**) |
| 10 | Poor food data | Half or more of barcode scans miss fibre, sodium and sugar | [Cal AI](https://play.google.com/store/apps/details?id=com.viraldevelopment.calai), Play India, Dec 2026 |

## 5. Top 10 loved features

Shares are from 50 recent positive reviews coded by hand; ranges are wide. Rows 6 to 10 rest on two or three reviews each.

| # | Loved | Share | Paraphrased example | Source |
|---|---|---|---|---|
| 1 | Visible results | 20% | Went from 87 kg to 66 kg and calls it life-changing | [FITTR](https://apps.apple.com/in/app/id1332568703), Apple India, Dec 2026 |
| 1 | Ease of use | 20% | Makes food logging much simpler | [MyFitnessPal](https://apps.apple.com/us/app/id341232718), Apple US, Apr 2025 |
| 3 | Human coaches | 16% | Coach listens and gives practical advice | [Fitelo](https://apps.apple.com/ae/app/id1323938554), Apple UAE, May 2025 |
| 4 | Reliable tracking | 14% | Likes accurate distance, pace and routes | [Strava](https://apps.apple.com/my/app/id426826309), Apple Malaysia, Jun 2026 |
| 5 | Plans that adapt | 6% | Adjusts workouts from feedback | [Freeletics](https://apps.apple.com/za/app/id654810212), Apple South Africa, Jul 2026 |
| 6 | Community | 4% | Welcoming, with a real person guiding you | [FITTR](https://play.google.com/store/apps/details?id=com.squats.fittr), Play India, Nov 2026 |
| 6 | Support that responds | 4% | Complaint was fixed and now it works | [Cal AI](https://apps.apple.com/sg/app/id6480417616), Apple Singapore, Aug 2025 |
| 6 | Free access | 4% | Can carry on without paying | [Home Workout](https://apps.apple.com/in/app/id1313192037), Apple India, Sep 2025 |
| 6 | Works at home, no equipment | 4% | Good for training at home without gear | [Home Workout](https://apps.apple.com/ph/app/id1313192037), Apple Philippines, Aug 2026 |
| 6 | Motivation | 4% | Tracking keeps them going | [Strava](https://apps.apple.com/my/app/id426826309), Apple Malaysia, Apr 2026 |

## 6. The six things you asked me to look for

| Theme | What I found | Strength |
|---|---|---|
| Language barrier | 11 store mentions, mainly requests for Hindi or Marathi from 2016–2022. One [Reddit post](https://reddit.com/r/Fitness_India/comments/1rklr16/rescuing_my_mother_from_herbalife_desperate_for) (4 Mar 2026): someone wants Marathi or Hindi Zumba for their mother because app instructions are in English | **Weak**, and partly stale |
| Indian food data | Rare in store reviews. Reddit users say trackers can be off by up to 60% ([27 May 2026](https://reddit.com/r/indianfitness/comments/1tpb1n6/i_gave_up_on_calorie_tracker_apps_for_indian_food)) and that "dal" returns 47 entries ([11 Jun 2026](https://reddit.com/r/IndiaFitClub/comments/1u3dgt0/my_calorie_tracking_app_thinks_my_moms_dal)) | Medium |
| Paywall anger | Real, but smaller than keyword counts suggest: 14% by hand, 43% by keyword | Strong |
| Generic plans | 5% by hand | Medium |
| Motivation drop-off | Rare as a stated complaint (2.5%). Retention data shows it better: 3.7% of fitness app users remain at day 30 ([AppsFlyer via Spreadcast](https://spreadcast.app/resources/app-retention-benchmarks), 2 Nov 2026) | Medium |
| Trainer cost | [₹42,000 for three months with little change](https://reddit.com/r/Fitness_India/comments/1vx0z7j/personal_trainer_for_42k_per_3_months_worth_it) (24 Aug 2026); [₹13,000 a month asked](https://reddit.com/r/noida/comments/1va6gx8/somehow_i_arranged_money_for_gym_but_the_trainer) (29 Jul 2026) | Medium |

I read the Reddit threads as search results or excerpts; Reddit blocked some full pages.

## 7. Insights

| Observation | Evidence | Implication | Action |
|---|---|---|---|
| Change and bugs hurt more than price | 33% and 29% by hand | Polish beats feature count | Freeze features on 28 December |
| People stay when they see progress | Results 20% | The first session must show a result | Show a before-and-after number within two minutes |
| Being asked to pay after effort feels like betrayal | Home Workout review above | Trust is a differentiator | Free, no login, nothing locked |
| Out-of-breath users like speaking | One [Reddit user](https://reddit.com/user/Kabir_kundra/comments/1v74xnh/) prefers Hindi voice logging mid-set (26 Jul 2026) | Voice fits the moment of effort | Use the breathlessness itself as the signal |
| Watches frustrate their owners | Sync 14% | "No device" is a benefit, not only a saving | Say "no watch, no camera" early |

The fourth row rests on one person. Treat it as an idea to test, not a finding.

## Confidence: Medium

Good for themes, weak for exact shares. Weakest on non-English speakers, who matter most to this product. **Ask five of them before the final submission.**
