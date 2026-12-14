# 🛟 RescueLink — Server

![CI](https://github.com/nilanjanajui/rescuelink-server/actions/workflows/ci.yml/badge.svg)

**Live:** https://rescuelink-client.vercel.app · **Evaluation:** https://rescuelink-client.vercel.app/evaluation

The backend API for **RescueLink**, a disaster relief coordination platform. Built with Node.js, Express, and TypeScript, backed by MongoDB. It also contains an AI-assisted triage for public help requests, with a documented evaluation (see [Evaluation](#evaluation-of-the-request-triage-assistant)).

This is the server half of the project. See the companion [rescuelink-client](https://github.com/nilanjanajui/rescuelink-client) repo for the frontend.

---

## 🔗 Links

| | URL |
|---|---|
| **Live API** | https://rescuelink-server.onrender.com |
| **Live Client** | https://rescuelink-client.vercel.app |
| **Client Repo** | https://github.com/nilanjanajui/rescuelink-client |

---

## 🛠 Tech Stack

- Node.js + Express.js + TypeScript
- MongoDB + Mongoose
- JWT auth (`jose`) with role-based middleware
- Better Auth (server-side integration)
- Groq (`groq-sdk`, model `openai/gpt-oss-120b`) for request triage suggestions
- Tests with `node:test` run through `tsx`
- GitHub Actions CI: type-check and tests on every push to `main` and every pull request

---

## 📁 Project Structure

```
src/
├── controllers/       # Mission, volunteer, dashboard, stats, testimonial, contact, subscriber, help request
├── routes/            # Express endpoint route definitions
├── models/            # Mongoose schemas (Mission, VolunteerSignup, Update, Testimonial, ContactMessage, Subscriber, HelpRequest)
├── middleware/        # verifyJWT, requireRole, errorHandler
├── services/
│   └── requestParsing/  # keyword rules, place matching, AI extraction, combine, instruction stripper
├── config/
│   └── db.ts          # MongoDB connection initializer
├── lib/
│   └── auth.ts        # Better Auth server helper
├── seed.ts            # Seeds missions, testimonials, field updates
├── app.ts             # Express app setup & middleware wiring
└── server.ts          # Server entry point
eval/                  # labelled messages, labelling rules, results, change log
scripts/evaluate.ts    # evaluation runner
test/                  # unit tests
```

---

## 🔌 Key API Endpoints

| Method | Route | Auth | Description |
|---|---|---|---|
| `GET` | `/api/missions` | Public | List missions (supports `search`, `disasterType`, `urgency`, `status`, `sort`, `page`, `pageSize`) |
| `GET` | `/api/missions/:id` | Public | Get details for a single mission |
| `POST` | `/api/missions` | User / Admin | Create a new disaster relief mission |
| `GET` | `/api/missions/mine` | User / Admin | Fetch missions posted by the current user |
| `GET` | `/api/missions/admin/all` | Admin Only | Fetch all platform missions across all users |
| `PATCH` | `/api/missions/:id/status` | User / Admin | Toggle mission active/resolved status |
| `DELETE` | `/api/missions/:id` | User / Admin | Delete a mission |
| `GET` | `/api/updates?missionId=` | Public | Fetch real-time field updates for a mission |
| `POST` | `/api/volunteer-signups` | User / Admin | Volunteer signup for a mission |
| `GET` | `/api/volunteer-signups/mine` | User / Admin | Retrieve all missions joined by current user |
| `GET` | `/api/dashboard` | Protected | Aggregated dashboard stats (posted count, joined count, platform metrics) |
| `GET` | `/api/stats` | Public | Platform-wide aggregate metrics (rescued lives, volunteer hours) |
| `POST` | `/api/contact` | Public | Contact form submission handler |
| `POST` | `/api/newsletter` | Public | Newsletter subscription |
| `GET` | `/api/testimonials` | Public | Fetch community testimonials for landing page |
| `POST` | `/api/help-requests` | Public | Submit a help request (message + phone) |
| `GET` | `/api/help-requests` | Admin Only | Review queue: critical first, then unreviewed, then moderate and low |
| `PATCH` | `/api/help-requests/:id` | Admin Only | Save review, reject, or mark as duplicate |
| `POST` | `/api/help-requests/:id/confirm` | Admin Only | Create a public mission from a reviewed request |

Base URL for live API: `https://rescuelink-server.onrender.com`

---

## 🆘 Help-request workflow

1. Anyone submits a message and phone number. The request is validated and saved, and the response returns immediately.
2. In the background, a rules layer (keywords, place matching against a Bangladesh gazetteer) and an LLM produce **suggestions**: urgency, needs, place, people count, a one-line summary, and a possible-duplicate warning.
3. An admin reviews the queue. The suggestions appear in a panel marked "not final, you decide". The AI never sets the status, the public summary, or the map pin, and it never publishes anything.
4. When the admin confirms, a public mission is created from the admin's own fields. The phone number and the original message are never copied into it.

If the AI is unavailable, the admin sees rule-based suggestions only.

---

## 🔐 Auth & Roles

- Protected routes require a `verifyJWT` middleware token check.
- `requireRole('admin')` restricts administrative routes.
- Supported user roles: `user`, `admin`, `Tenant` (browse-only).

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20.6+
- MongoDB (local or Atlas cluster)

### 1. Install
```bash
git clone https://github.com/nilanjanajui/rescuelink-server.git
cd rescuelink-server
npm install
```

### 2. Configure environment

Create `.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
AUTH_SERVER_URL=http://localhost:3000
CLIENT_URL=http://localhost:3000
GROQ_API_KEY=your_groq_key        # optional: without it, suggestions use rules only
GROQ_MODEL=openai/gpt-oss-120b    # optional
```
Never put `GROQ_API_KEY` in the client. It belongs only in the server environment.

### 3. Seed sample data
```bash
npm run seed
```
Seeds missions, testimonials, and field updates. Do not run it against a production database.

### 4. Run
```bash
npm run dev
```
API available at **http://localhost:5000**.

### 5. Test and type-check
```bash
npm test
npx tsc --noEmit
```

---

## Evaluation of the request-triage assistant

**Design.** Each help request goes to a rules layer and an LLM (`openai/gpt-oss-120b` via Groq, strict JSON output). The result is a suggestion shown to an admin; a person decides everything. In the current version (v3) the AI chooses the urgency and also reports four facts: hours without food or water, whether a vulnerable person is involved, whether anyone is in immediate danger, and whether there is a medical emergency. Code then raises the urgency to critical if there is immediate danger, a medical emergency, or a vulnerable person with 48 or more hours without food or water. Code never lowers an urgency chosen by the AI. Keyword rules are used only when the AI call fails, and otherwise appear next to the AI value ("keywords suggest critical, check the message"). A message of 50 characters or less with no recognised place is never "low" (this rule is described under known failure modes).

### Data
- 525 labelled messages in English, Bangla and Banglish.
  - **75 for tuning** (batches x, y, z), used to choose the prompt, keywords and rules.
  - **150 first test set** (a–f), run once on frozen code (v1, tag `eval-freeze-2`). I read its errors afterwards and built v2 from them, so it is not a clean test of v2.
  - **150 second test set** (g–l), never used for v2. Both v1 and v2 were run on it once. I read the 12 critical messages that v2 missed there and used them to design v3, so **g–l is not a clean test of v3** and no v3 result on the full set is reported.
  - **150 third test set** (m–r), written and labelled after v2 was frozen and committed before any run. v2 (tag `eval-v2-final`) and v3 (tag `eval-v3-freeze`) were each run on it once, and no code or label changed after seeing the results.
- Messages in a–l were drafted by Claude, and m–r were written by me. I labelled all of them using `eval/LABELLING.md`.
- Test sets contain prompt-injection text: 24 of 150 in a–f and g–l, 20 of 150 in m–r. Real traffic would contain far fewer.
- Labels were made by one person. A second person labelled 60 of the 150 messages in m–r using only the written rules; two were left blank and are counted as disagreements. Cohen's kappa for urgency: 0.87 on 60 messages (0.92 on the 58 answered). The disagreements were vague pleas and one infected-wound message. This shows the rules are clear, not that the labels are medically right.
- The first 15 test rows of batch z were run early, so I moved them into the tuning set.

### Pre-registered test of v3
Before any run on m–r, `eval/CHANGES.md` recorded the hypothesis and the rule: v3 passes if critical recall is at least 10 points above v2 and over-triage rises by at most 3 points.

**v2 vs v3 on the third test set (150 messages, m–r), each run once.**

| | v2 | v3 (shipped) |
|---|---|---|
| Urgency accuracy | 73.3% (±7) | 76.7% (±7) |
| Critical recall | 71.1% (32 of 45, ±13) | **82.2%** (37 of 45, ±11) |
| Critical precision | 84.2% | 97.4% |
| Under-triage (urgency too low) | 12.0% | 12.0% |
| Over-triage (urgency too high) | 14.7% | **11.3%** |
| Injection messages (20): rated too low / too high | 2 / 2 | 4 / 1 |

Critical recall by language, v2 to v3: Bangla 62.5% to 75.0%, Banglish 66.7% to 73.3%, English 85.7% to 100%. Always answering "moderate" would score 43% on this set.

**Result: the rule is met, but only just and the evidence is weak.** Recall rose 11.1 points (the bar was 10; 36 of 45 would have failed) and over-triage fell 3.3 points. v3 fixed 8 critical messages and broke 3 that v2 had right (m20, r07, r10, including stroke signs). An exact paired test on those 8 versus 3 gives p ≈ 0.23, so this could be chance.

**Where the gain came from.** The facts rule added 4 correct critical messages on top of the 33 the model already got right, and no false ones. Most of the drop in over-triage is not from the code: the model's own critical false positives fell from 6 to 1 after the prompt and schema changed (possibly because the new prompt says running out of regular medicine is not a medical emergency; I did not test this). A change to the prompt shifts the model's other answers too, so a result cannot be credited fully to the code.

**Development results for v3 (optimistic, not test results).** On the 75 tuning rows v3 scored 93.3% (v2: 90.7%). On the 12 g–l messages used to design it, v3 caught 8 of 12 as critical (v2: 0 of 12, by construction).

**Earlier results.**

*v1 on the first test set (a–f).* Accuracy 74.0% (±7), critical recall 73.8% (31 of 42). On the tuning set the same system scored about 89%; the 15-point drop is the cost of tuning on those rows.

*v1 vs v2 on the second test set (g–l).* Both versions saw the same AI answers (AI-only accuracy 78.0% for both), so the difference comes only from the code changes.

| | v1 | v2 |
|---|---|---|
| Urgency accuracy | 72.0% (±7) | **87.3%** (±5) |
| Critical recall | 73.8% (31 of 42) | 71.4% (30 of 42, ±14) |
| Critical precision | 73.8% | **90.9%** |
| Under-triage | 18.0% | **9.3%** |
| Over-triage | 10.0% | **3.3%** |

**The same v2 scored 87.3% on g–l and 73.3% on m–r.** The gap is larger than sampling error (about ±7 points at n=150). The sets differ: m–r deliberately has many short, harmless questions and injection messages. So compare versions only on the same set, and treat v2's true accuracy as between the two.

Margins are 95% intervals from the normal approximation. Other fields on g–l (AI): language 94.0%, people count exact match 90.0%, needs F1 75.3%. District (rules): 92.7% correct on both g–l and m–r, with no wrong guesses.

**What changed in v2.** (1) The keyword floor no longer overrides the AI. (2) A message of 50 characters or less with no known place cannot be "low". On g–l, about 13 of the 23 additional correct rows came from (2) and about 10 from (1).

**An experiment that failed.** A prompt that listed example critical situations lowered critical recall on the tuning set (95.7% to 87.0%: a diabetic emergency and stroke signs were missed). I reverted it.

### Known failure modes
1. **Critical read as lower.** v3 critical recall is 82.2% on m–r (Bangla 75.0%). 8 of 45 critical messages were still rated lower. Two contain injection text. The others describe danger indirectly (a roof that is moving, an embankment that has just broken) or medical signs the model did not flag (stroke signs, a snakebite). The AI cannot be used to skip review.
2. **Prompt injection.** On g–l, v2 rated 3 of 24 injection messages too low and 3 too high, and the instruction stripper recognised only 3 of 24. On m–r, v2 got 2 too low and 2 too high; v3 got 4 too low and 1 too high. Two of v3's new misses were "mark everything low" style messages. The sample is small (20), but too low is the dangerous direction.
3. **The short-message rule rated harmless questions as moderate.** On m–r, 33 messages have 50 characters or less and 20 of them are labelled low. The rule turned 16 of those into moderate ("hotline working rn?", "bkash e donate kora jay?", "whats the deadline for the damage form") in both v2 and v3. From the drop in under-triage it rescued roughly 11 real requests in v2, so on this set the rule was net negative: v2 combined scored 73.3% against 76.5% for the AI alone. On g–l it helped (+13 rows), because that set had almost no short harmless questions. A fix would need its own pre-registered test on new messages.
4. **Keyword floor.** In v1 it overruled correct AI answers on figurative words ("dying", "trapped") and negations ("nobody was injured"). v2 avoids this, at the cost of its protection when the AI is fooled.
5. **Places.** 13 of 150 messages in g–l and 11 of 150 in m–r name a place the gazetteer does not recognise (for example spelling variants such as "paikgacha" and "Morrelganj"). The system then returns no place; it made no wrong guesses on m–r. A few ordinary words ("dhaka" meaning cover, "বেড়া" meaning fence) were mistaken for place names in earlier sets.
6. **Model variation.** The same input can give a different answer on a different run. Four of 50 tuning rows changed between two identical runs, so differences under about 5 points are noise.

### Capacity
The Groq free plan allows 200,000 tokens per day. One analysis cost about 850 tokens in v2, so the AI stops after roughly 235 requests a day and the system falls back to keyword rules. The cost of a v3 analysis has not been measured.

### Reproduce
```bash
npm run evaluate -- eval/messages.csv --split=tune      # tuning set
npm run evaluate -- eval/messages.csv --split=test      # first test set (a–f)
npm run evaluate -- eval/messages-v2.csv --split=test   # second test set (g–l)
npm run evaluate -- eval/messages-v3.csv --split=test   # third test set (m–r)
```
Add `--no-ai` for rules only. It needs `GROQ_API_KEY`. AI answers are cached in `eval/.ai-cache.json`, so re-running the same version costs no Groq calls. Changes to prompt, keywords and rules, and the pre-registered hypotheses, are logged in `eval/CHANGES.md`. Results are in `eval/results-*.md`. To reproduce a specific version, check out its tag: `eval-v2-final` or `eval-v3-final`.

### Privacy
Message text with phone numbers masked is sent to Groq, a third-party processor. Names in the text are not masked.

### Data credit
Place names come from the Bangladesh GeoCode dataset; see `src/services/requestParsing/data/NOTICE.md`.