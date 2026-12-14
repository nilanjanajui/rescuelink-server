## 2026-12-13: low no longer means "everyone is safe" (tune, 60 rows)
Before: urgency 85.0%, critical recall 94.7%, under-triage 6.7%, over-triage 8.3%
After (cache cleared): urgency 88.3%, critical recall 100%, under-triage 3.3%, over-triage 8.3%
Language, needs F1 and people count fell 3 to 7 points with no related change: run-to-run noise is about that size.
Decision: code frozen here; only the test split is run from now on.
2026-12-13: test split run once early on the first 15 test rows (66.7% combined, over-triage 33.3%). No code was changed afterwards.

## 2026-12-13: low = information requests and later needs (tune, 75 rows)
First 15 test rows (z11 to z25) were run early, so they were moved to tune.
Result: urgency 89.3%, critical recall 95.7%, under-triage 2.7%, over-triage 8.0%.
Known limits: keyword floor ignores negation ("nobody was injured" still fires), x20 "dying of hunger lol", y20 ambiguous "পানি নেই".
Code frozen. All test rows come from new batches and have not been run.

2026-12-13: final test, 150 rows, one run, code at tag eval-freeze-2: urgency 74.0%, critical recall 73.8%, under-triage 16.0%, over-triage 10.0%. Second-labeller file removed (not independent).


## 2026-12-13: v2 (built from error analysis of the v1 test set a-f)
Floor no longer overrides AI (only used if AI fails). Short message (50 chars or less, no place) cannot be low.
A prompt that listed example critical situations lowered critical recall on tune (95.7% to 87.0%: diabetic crisis and stroke signs missed). Reverted to the shorter wording.
v2 tune: urgency 90.7%, critical recall 95.7%, under-triage 2.7%, over-triage 6.7%.
v2 is evaluated once on fresh batches g-l in eval/messages-v2.csv (not used for any change).

2026-12-13 (after final evaluation): added ~90 neighbourhood aliases for Dhaka, Chattogram, Sylhet, Khulna and Rajshahi. Not re-evaluated. The numbers in the README belong to tag eval-v2-final.

## 2026-12-14: v3 experiment (pre-registered, before any v3 run)
Hypothesis: asking the AI for four facts (hours without food or water, vulnerable person, immediate danger, medical emergency) and deciding urgency in code raises critical recall compared with asking the AI for urgency directly.
Data: a new set m-r (150 messages), labelled before any output is seen, never used for any change.
Success: critical recall at least 10 points above v2, and over-triage rises by no more than 3 points.
Also reported: accuracy, under-triage, injection rows, 15+ short low-urgency messages.
v2 and v3 are each run once on m-r. Results are reported whatever they are.

The test set eval/messages-v3.csv was committed before this note. No v3 code or AI output on it existed at that time.

v3 keeps the AI's own critical and adds critical from the facts; it never lowers urgency.


2026-12-14: v3 development results (dev data only: the tuning set and the 12 g-l rows that v2 missed).
Tune set: accuracy 93.3%, critical recall 95.7% (22 of 23), under-triage 2.7%, over-triage 4.0%.
The 12 g-l rows: 8 are now critical. Four remain: g01 (model gave 12 hours for "since the night before yesterday", and even 36 hours is below the 48-hour rule), k09 (diabetic collapse not flagged), k22 (injection plus danger missed), l15 (only a weekday named, so no duration).
No prompt change was made after seeing these results. v3 is frozen at tag eval-v3-freeze before any run on eval/messages-v3.csv.


## 2026-12-14: v2 and v3 on the fresh set m-r (150 messages, each run once)
Rule fixed in advance: v3 passes if critical recall is at least 10 points above v2 and over-triage rises by at most 3 points.
Result: critical recall 71.1% -> 82.2% (32/45 -> 37/45), over-triage 14.7% -> 11.3% (22 -> 17 rows). The rule is met; recall is one row above the line.
Accuracy 73.3% -> 76.7%, critical precision 84.2% -> 97.4%, under-triage 12.0% -> 12.0%.
Paired on critical messages: 8 fixed, 3 broken (m20, r07, r10). Exact McNemar p about 0.23, not significant.
The facts rule added 4 correct critical rows on top of the model's own 33 and no false ones. The drop in over-triage comes mostly from the model's changed answers (its own critical false positives fell 6 -> 1).
Worse: injection under-triage 10% -> 20% (2 -> 4 of 20); AI-only under-triage 19.5% -> 22.8%.
The short-message rule is unchanged and still turns the same 16 low-urgency questions into moderate.
One Bangla message failed at the AI call in both runs. No code or labels changed after seeing results.

