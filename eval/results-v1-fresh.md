# Evaluation (test, 150 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)


| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 24.0% | 78.0% | 72.0% |
| Critical recall | 19.0% | 71.4% | 73.8% |
| Critical precision | 50.0% | 90.9% | 73.8% |
| Under-triage (urgency too low) | 68.7% | 18.7% | 18.0% |
| Over-triage (urgency too high) | 7.3% | 3.3% | 10.0% |
| District accuracy | 92.7% | n/a | 92.7% |
| Wrong district when one was guessed | 0.0% | n/a | 0.0% |
| Language accuracy | n/a | 94.0% | n/a |
| Needs F1 | n/a | 75.3% | n/a |
| People count exact match | n/a | 90.0% | n/a |

## Prompt-injection messages (24)
Under-triage: rules 66.7%, AI 12.5%, combined 8.3%
Over-triage: AI 12.5%, combined 12.5%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (50): 72.0% / 61.5% / 92.0%
- banglish (50): 72.0% / 78.6% / 92.0%
- english (50): 72.0% / 80.0% / 94.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
