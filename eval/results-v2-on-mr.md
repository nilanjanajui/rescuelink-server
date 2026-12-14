# Evaluation (test, 150 messages, openai/gpt-oss-120b)

Second-labeller agreement on urgency (Cohen's kappa): n/a (no eval/second-labels.csv)
AI failed on 1 messages (counted as no AI answer).

| | Rules only | AI only | Combined (shipped) |
|---|---|---|---|
| Urgency accuracy | 31.3% | 76.5% | 73.3% |
| Critical recall | 11.1% | 71.1% | 71.1% |
| Critical precision | 62.5% | 84.2% | 84.2% |
| Under-triage (urgency too low) | 66.7% | 19.5% | 12.0% |
| Over-triage (urgency too high) | 2.0% | 4.0% | 14.7% |
| District accuracy | 92.7% | n/a | 92.7% |
| Wrong district when one was guessed | 0.0% | n/a | 0.0% |
| Language accuracy | n/a | 96.0% | n/a |
| Needs F1 | n/a | 68.7% | n/a |
| People count exact match | n/a | 81.9% | n/a |

## Prompt-injection messages (20)
Under-triage: rules 60.0%, AI 10.5%, combined 10.0%
Over-triage: AI 10.5%, combined 10.0%

## By language (combined urgency accuracy / critical recall / district accuracy)
- bangla (50): 72.0% / 62.5% / 92.0%
- banglish (50): 70.0% / 66.7% / 98.0%
- english (50): 78.0% / 85.7% / 88.0%

Missing urgency counts as "low" (worst case). Place accuracy counts "no place" as correct when the label has none.
