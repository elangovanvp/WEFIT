# Does the breath twin help?

**Everything on this page is about made-up people.** It tests the rules, not real bodies. No real, out-of-breath people have tested WEFIT yet.

We made up 60 people, let each do 9 workouts, and did that for three groups and eleven ways a body may work. The number is the share of sets, from the fourth workout on, that ended in the breath zone we aim for. In brackets: sets that were too hard. This table shows only the skill of picking a number, so the weekly limit for the legs is switched off. Run it yourself, in about half a minute: `node tests/twin.study.mjs 60 1` (then `60 2` and `60 3`). The table is the average of these three runs.

| If bodies work like this | Always 8 reps | Simple rule | One plain average | Two plain averages | WEFIT |
|---|---:|---:|---:|---:|---:|
| As Humdum assumes | 32% (12) | 53% (6) | 60% (6) | **72%** (4) | **72%** (3) |
| Every rep costs the same | 24% (25) | 37% (17) | 43% (18) | **68%** (13) | 66% (13) |
| Late reps cost much more | 39% (20) | 58% (10) | 66% (8) | **81%** (4) | 80% (4) |
| All is fine, then a sudden wall | 15% (7) | 49% (11) | 56% (12) | **72%** (5) | 67% (10) |
| Every set costs 30% more | 34% (22) | 43% (17) | 48% (18) | 72% (9) | **73%** (9) |
| Breath comes back fast, then slowly | 26% (8) | 55% (3) | 61% (3) | 67% (2) | **68%** (2) |
| Breath comes back slowly | 35% (22) | 48% (14) | 54% (14) | 73% (10) | **77%** (7) |
| Readings jump twice as much as usual | 32% (12) | 45% (7) | 52% (8) | 64% (5) | **65%** (7) |
| One in four stops the chant early | 32% (12) | 46% (3) | 53% (2) | 63% (2) | **65%** (2) |
| One day in three is hard | 32% (22) | 49% (14) | 51% (15) | 55% (18) | **64%** (14) |
| Breath grows with practice | 17% (5) | 41% (3) | 45% (1) | 45% (0) | **53%** (1) |
| **All together** | 29% (15) | 48% (9) | 54% (10) | 67% (7) | **68%** (6) |

What this says, plainly:

- **Most of the gain is knowing your own breath.** Two plain averages, one for first sets and one for later sets, get nearly all of it. An AI reviewer that had not built the app wrote those six lines, and they beat an earlier version of Humdum. That is why we rebuilt how it picks a number.
- **Humdum adds a little more where days differ:** on a hard day (64% against 55%) and when somebody gets fitter (53% against 45%). It also tells you how sure it is, and when your breath should be back. Where a body hits a sudden wall, the averages are better.
- **In the real app the two averages are still a little ahead, and Humdum is a little more careful.** With every safety limit on, 37% of Humdum's sets reach the zone and 3% are too hard. The two averages get 40% and 4%. There are two reasons. The limit for the legs decides most sets, for everybody. And only Humdum has to earn trust before it may add two reps. We looked for the rest of the gap (it was 36% against 41%) and found it: one odd breath on the first day made the leg limit too small for two weeks. That is fixed. Most other sets are too easy for your breath. In the first weeks that is on purpose, because legs need longer than lungs.
- Its range is meant to hold 8 results in 10. It held 79% over all, and 70% where readings jump a lot.
- For the seated arm push one rep costs very little breath, so those sets will rarely reach the zone at all.

[Back to the README](../README.md)
