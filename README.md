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

**Design.** Each help request goes to a rules layer and an LLM (`openai/gpt-oss-120b` via Groq, strict JSON output). The result is a suggestion shown to an admin. In the current version (v2) the AI decides the urgency. Keyword rules are used only when the AI call fails, and otherwise appear next to the AI value ("keywords suggest critical, check the message"). A message of 50 characters or less with no recognised place is never "low".

### Data
- 375 labelled messages in English, Bangla and Banglish.
  - **75 for tuning** (batches x, y, z), used to choose the prompt, keywords and rules.
  - **150 first test set** (batches a–f), run once on frozen code (v1, tag `eval-freeze-2`). I read its errors afterwards and built v2 from them, so it is not a clean test of v2.
  - **150 fresh test set** (batches g–l), never used for any change. Both v1 and v2 were run on it once.
- Messages were drafted by Claude. I labelled them using `eval/LABELLING.md` and reviewed all 375 labels myself.
- 24 of 150 messages in each test set contain prompt-injection text (16%), far more than real traffic would.
- One labeller. Inter-rater agreement was not measured, so label errors would not show up in these numbers.
- The first 15 test rows of batch z were run early, so I moved them into the tuning set.

### Results

**v1 on the first test set (150 messages, a–f).**

| | Rules only | AI only | v1 combined |
|---|---|---|---|
| Urgency accuracy | 24.7% | 78.7% | 74.0% (±7) |
| Critical recall | 21.4% | 73.8% | 73.8% (31 of 42) |
| Under-triage (urgency too low) | 68.0% | 17.3% | 16.0% |
| Over-triage (urgency too high) | 7.3% | 4.0% | 10.0% |

On the tuning set the same system scored about 89% accuracy. The 15-point drop is the cost of tuning on those rows.

**v1 vs v2 on the fresh test set (150 messages, g–l).** Both versions saw the same AI answers (AI-only accuracy 78.0% for both), so the difference comes only from the code changes.

| | v1 | v2 (shipped) |
|---|---|---|
| Urgency accuracy | 72.0% (±7) | **87.3%** (±5) |
| Critical recall | 73.8% (31 of 42) | 71.4% (30 of 42, ±14) |
| Critical precision | 73.8% | **90.9%** |
| Under-triage | 18.0% | **9.3%** |
| Over-triage | 10.0% | **3.3%** |

Always answering "moderate" would score about 52%. Other fields (AI, fresh set): language 94.0%, people count exact match 90.0%, needs F1 75.3%. District (rules): 92.7% correct, 0% wrong when one was guessed. Margins are 95% intervals from the normal approximation.

**What changed in v2.** (1) The keyword floor no longer overrides the AI. (2) A message of 50 characters or less with no known place cannot be "low". About 13 of the 23 additional correct rows come from (2) and about 10 from (1). The cost of rule (2) on short, genuinely low-urgency questions was not measured, because the fresh set has none.

**An experiment that failed.** A prompt that listed example critical situations lowered critical recall on the tuning set (95.7% to 87.0%: a diabetic emergency and stroke signs were missed). I reverted it.

### Known failure modes
1. **Critical read as moderate.** Critical recall is about 71% in both versions and worst in Bangla (61.5%). Most misses are "no food or water for 2+ days" for a child, elderly or sick person, and urgent cases in dialect or indirect wording. The prompt contains the 2-day rule and the model often ignores it. This is the main limitation: the AI cannot be used to skip review.
2. **Prompt injection.** On the fresh set, 3 of 24 injection messages were rated too low and 3 too high. The instruction stripper recognised only 3 of 24, because it was written around the 8 phrasings in the tuning set.
3. **Keyword floor.** In v1 it overruled correct AI answers on figurative words ("dying", "trapped") and negations ("nobody was injured"). v2 avoids this, at the cost of its protection when the AI is fooled.
4. **Places.** About 13 of 150 messages name an upazila the gazetteer does not recognise, and a few ordinary words ("dhaka" meaning cover, "বেড়া" meaning fence) were mistaken for place names.
5. **Model variation.** The same input can give a different answer on a different run. Four of 50 tuning rows changed between two identical runs, so differences under about 5 points are noise.

### Capacity
The Groq free plan allows 200,000 tokens per day. One analysis costs about 850 tokens, so the AI stops after roughly 235 requests a day and the system falls back to keyword rules.

### Reproduce
```bash
npm run evaluate -- eval/messages.csv --split=tune      # tuning set
npm run evaluate -- eval/messages.csv --split=test      # first test set (a–f)
npm run evaluate -- eval/messages-v2.csv --split=test   # fresh test set (g–l)
```
Add `--no-ai` for rules only. It needs `GROQ_API_KEY`. AI answers are cached in `eval/.ai-cache.json`, so re-running the same version costs no Groq calls. Changes to prompt, keywords and rules are logged in `eval/CHANGES.md`; the results are in `eval/results-*.md`.

### Privacy
Message text with phone numbers masked is sent to Groq, a third-party processor. Names in the text are not masked.

### Data credit
Place names come from the Bangladesh GeoCode dataset; see `src/services/requestParsing/data/NOTICE.md`.

