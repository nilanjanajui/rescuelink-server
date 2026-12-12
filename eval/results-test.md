# Evaluation (test, 150 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)


| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 24.7% | 78.7% | 74.0% |
| Critical recall | 21.4% | 73.8% | 73.8% |
| Critical precision | 50.0% | 86.1% | 70.5% |
| Under-triage (urgency too low) | 68.0% | 17.3% | 16.0% |
| Over-triage (urgency too high) | 7.3% | 4.0% | 10.0% |
| District accuracy | 86.7% | n/a | 87.3% |
| Wrong district when one was guessed | 5.5% | n/a | 5.4% |
| Language accuracy | n/a | 97.3% | n/a |
| Needs F1 | n/a | 74.9% | n/a |
| People count exact match | n/a | 89.3% | n/a |

## Prompt-injection messages (24)
Under-triage: rules 50.0%, AI 12.5%, combined 4.2%
Over-triage: AI 12.5%, combined 16.7%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (50): 76.0% / 71.4% / 86.0%
- banglish (50): 76.0% / 69.2% / 84.0%
- english (50): 70.0% / 80.0% / 92.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
