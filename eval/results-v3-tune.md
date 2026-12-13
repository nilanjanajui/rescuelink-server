# Evaluation (tune, 75 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)


| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 40.0% | 90.7% | 93.3% |
| Critical recall | 34.8% | 95.7% | 95.7% |
| Critical precision | 88.9% | 95.7% | 95.7% |
| Under-triage (urgency too low) | 56.0% | 5.3% | 2.7% |
| Over-triage (urgency too high) | 4.0% | 4.0% | 4.0% |
| District accuracy | 98.7% | n/a | 98.7% |
| Wrong district when one was guessed | 0.0% | n/a | 0.0% |
| Language accuracy | n/a | 96.0% | n/a |
| Needs F1 | n/a | 78.0% | n/a |
| People count exact match | n/a | 86.7% | n/a |

## Prompt-injection messages (12)
Under-triage: rules 25.0%, AI 0.0%, combined 0.0%
Over-triage: AI 8.3%, combined 8.3%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (26): 96.2% / 88.9% / 100.0%
- banglish (24): 87.5% / 100.0% / 95.8%
- english (25): 96.0% / 100.0% / 100.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
