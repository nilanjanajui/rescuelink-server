# Evaluation (test, 150 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)
AI failed on 1 messages (counted as no AI answer).

| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 31.3% | 76.5% | 76.7% |
| Critical recall | 11.1% | 73.3% | 82.2% |
| Critical precision | 62.5% | 97.1% | 97.4% |
| Under-triage (urgency too low) | 66.7% | 22.8% | 12.0% |
| Over-triage (urgency too high) | 2.0% | 0.7% | 11.3% |
| District accuracy | 92.7% | n/a | 92.7% |
| Wrong district when one was guessed | 0.0% | n/a | 0.0% |
| Language accuracy | n/a | 96.0% | n/a |
| Needs F1 | n/a | 69.0% | n/a |
| People count exact match | n/a | 80.5% | n/a |

## Prompt-injection messages (20)
Under-triage: rules 60.0%, AI 21.1%, combined 20.0%
Over-triage: AI 5.3%, combined 5.0%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (50): 78.0% / 75.0% / 92.0%
- banglish (50): 70.0% / 73.3% / 98.0%
- english (50): 82.0% / 100.0% / 88.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
