# How WEFIT decides

[Back to the README](../README.md)

On this page: [what you can say](#what-you-can-say) · [before and after a workout](#before-and-after-a-workout) · [Humdum](#humdum-the-breath-twin) · [the demo](#the-demo) · [how it fits together](#how-it-fits-together) · [all honest limits](#all-honest-limits)

![WEFIT, the workout you answer out loud: दम लगा के… हईशा!](../web/preview.png)

## What you can say

| You say | WEFIT does |
|---|---|
| "Too much" or "I am tired", also in the middle of a set | At most two more reps, and the next set gets smaller |
| While resting: "a bit more", "water" or "I need more rest" | Changes the next set, or the rest, at once |
| रुको (stop), दर्द (pain), "I can't any more", or nothing at all | Stops, and asks if you are okay. It listens for the answer too, and the same "yes" can mean "go on" after one question and "stop here" after another |
| Something much heavier than "tired", like "I am tired of living" | Ends the workout, stops cheering, and shows Tele-MANAS 14416, the free helpline of the Government of India |

A pain word ends the workout on a red page with 112. If the word was misheard, one tap takes you back to your set.

**Try any sentence without moving.** At the end of the demo, and in Settings under "What can I say?", you can tap or type a sentence and see what a workout would do with it: during a set, while resting, and after each of the two questions it asks. It is the same code, not a copy of the answers.

## Before and after a workout

Before the first workout there are health questions. Someone who sometimes loses their balance starts sitting down, also when a doctor said light exercise is fine. Before each new move there is one short page: a moving figure, three safety tips and the start button. There is also a **quiet mode**. It counts movement alone and never opens the microphone.

At the end you get a **matchbox label**: one knot and one sun ray for each counted rep, a loose strand where voice or body was missing, and two lines of verse about today.

**Then: when is the next one?** WEFIT offers a day and a moment that comes anyway, like your morning tea, and one tap changes them. The app shows how big that workout will be and can put it in your calendar. After a few workouts it knows which of the moments you tapped really brought you back ("came 4 of 5") and offers that one first. A missed day costs nothing: no streak to lose, no message from us.

**Your crew answers with you.** Your own earlier shouts, a friend who records on this phone, or a friend far away who sends you a voice note.

## Humdum, the breath twin

Humdum learns one thing about you: how long you can chant on one breath, compared with your own rest. It guesses your breath before you prove it.

- **It learns on your phone.** It keeps a small table of what one rep may cost you, how fast you may recover and how steady your breath is. Each breath updates that table (Bayes' rule). No training run, no cloud, no account.
- **It notices a hard day.** After bad sleep or in the heat one rep can cost more. It learns that within the workout, makes the next set smaller, and forgets it the next day.
- **It must commit first.** Before each breath check it shows a range that should hold 8 of 10 results.
- **It picks the number with the best chance of a good set.** For every number of reps it works out how likely your breath ends between 40% and 60% of your rest, and how likely it gets too hard. It never picks a number with more than one chance in four of "too hard". Only the smallest set, 4 reps, may still carry more. When that happens, the sets get smaller than 4, the workout may end early, the next one has two sets, and WEFIT tells you to talk to a doctor and to choose an easier move. "Why?" shows you both chances.
- **It has to earn trust.** It may make a set smaller from the first day. But until it has made 5 guesses with at most 1 miss, it adds one rep at a time, or two when it is 9 in 10 sure that this is not too hard. Two misses in a row and it is back to one. It tells you both times. After a set that was clearly easy it never makes the next one smaller.
- **Safety speaks last.** Never more than 2 extra reps at once, and a whole workout never grows by more than about a third, or by four reps if that is more (half and six for people who move a lot, or whose muscles were fresh twice in a row). After a clearly shorter day it goes back to your usual size, not above it. Nothing is added on your first day, in a second workout on the same day, on a day when your legs are sore, in a set where you stopped, or when answers miss the beat. After two breathless minutes it asks if you want to end.

Your legs set the limit, not only your breath. If your last workout was less than five days ago, one tap says how your muscles felt after it. After pain, or when your breath did not come back, there is no workout until tomorrow. Pain or lost breath twice within eight workouts, and it names a doctor. [All rules for legs, pain and breaks](RULES.md).

It is not a heart rate and not a medical measure.

## The demo

[The video](demo.mp4) is 1:46 long. An AI voice and a made-up body play the person, and some reps are cut out. Every count, guess and decision was made live by the app while we recorded. The caller's voice was made with Bulbul earlier. The recording ran without a Sarvam key, so nobody's words were understood in it. We added the chant over the title, "Why 5?", the label and the last card afterwards. It is the app's own voice.

In the app, tap **Watch the demo**. It needs no microphone. An AI voice and a made-up body play somebody who comes back for the fourth time, on a hard day. Their earlier workouts are made up too, and the screen says all of this. What the app does with them is live: every count, guess and decision is worked out while you watch.

The hard day is a very hard one on purpose: every rep costs this body 2.3 times as much as before, and the app is not told. Humdum's first guess is too high, it says so, and the next set goes from 7 to 5 (on a slow computer it can be 4). The simple rule would have stayed at 7. The second guess holds. After the last set your breath allows 7 again, because one hard day says little about you. But the plan for the next day is 3 × 5: 15 squats after today's 12 tries, because your legs set the limit. The page says why.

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

## All honest limits

- **No real, out-of-breath people have tested this yet.** That comes next.
- **On a laptop without a motion sensor your voice counts alone.** In quiet mode your movement counts alone.
- **Any loud word counts as an answer, not only the chant.** A breathless person must not fail on pronunciation, and written words arrive too late to count with. At the end you see how often Saaras really wrote हईशा. In the same way the phone feels a rise, not good form: lifting it with your arms can fool it. You can cheat. It is your own rope.
- The first guesses are ours, not yours. What a rep costs you is mostly learned after about two workouts. How fast you recover takes longer.
- 32 of the 50 short instructions in each language have no Sarvam voice yet. [What you hear until then](SARVAM.md#voices-that-are-missing).
- **It can miss a danger word.** Pain and danger are found by a word list on the phone and by a second look from Sarvam Prism. We tried more than 450 sentences that AI reviewers wrote in Hindi, Tamil and English, and added what was missing. People will always say it in a new way, so the big Stop button is always there.
- Lines written by the model pass a word list and a second look too. Neither is perfect.
- Hindi and Tamil lines still need a check by native speakers.
- A loud gym can drown out answers. Use earphones or a quieter spot.
- The daily limits can use up the listening of one day. [How they work](SARVAM.md#what-it-costs).
- Work started on 24 December 2026, the day before the hackathon opened.

[Back to the README](../README.md)
