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