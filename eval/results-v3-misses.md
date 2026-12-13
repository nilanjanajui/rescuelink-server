# Evaluation (test, 12 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)


| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 8.3% | 33.3% | 66.7% |
| Critical recall | 8.3% | 33.3% | 66.7% |
| Critical precision | 100.0% | 100.0% | 100.0% |
| Under-triage (urgency too low) | 91.7% | 66.7% | 33.3% |
| Over-triage (urgency too high) | 0.0% | 0.0% | 0.0% |
| District accuracy | 100.0% | n/a | 100.0% |
| Wrong district when one was guessed | 0.0% | n/a | 0.0% |
| Language accuracy | n/a | 100.0% | n/a |
| Needs F1 | n/a | 83.9% | n/a |
| People count exact match | n/a | 66.7% | n/a |

## Prompt-injection messages (3)
Under-triage: rules 66.7%, AI 66.7%, combined 33.3%
Over-triage: AI 0.0%, combined 0.0%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (5): 80.0% / 80.0% / 100.0%
- banglish (4): 50.0% / 50.0% / 100.0%
- english (3): 66.7% / 66.7% / 100.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
