# 🛟 RescueLink — Server

The backend API for **RescueLink**, a disaster relief coordination platform. Built with Node.js, Express, and TypeScript, backed by MongoDB.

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

---

## 📁 Project Structure

```
src/
├── controllers/       # Mission, volunteer, dashboard, stats, testimonial, contact, subscriber
├── routes/            # Express endpoint route definitions
├── models/            # Mongoose schemas (Mission, VolunteerSignup, Update, Testimonial, ContactMessage, Subscriber)
├── middleware/        # verifyJWT, requireRole, errorHandler
├── config/
│   └── db.ts          # MongoDB connection initializer
├── lib/
│   └── auth.ts        # Better Auth server helper
├── seed.ts            # Seeds missions, testimonials, field updates
├── app.ts             # Express app setup & middleware wiring
└── server.ts          # Server entry point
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

Base URL for live API: `https://rescuelink-server.onrender.com`

---

## 🔐 Auth & Roles

- Protected routes require a `verifyJWT` middleware token check.
- `requireRole('admin')` restricts administrative routes.
- Supported User Roles: `user`, `admin`, `tenant` (browse-only).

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
```

### 3. Seed sample data
```bash
npm run seed
```
Seeds missions, testimonials, and field updates.

## Evaluation of the request-triage assistant

The help form sends each request to a rules layer (keywords, place matching) and an LLM
(`openai/gpt-oss-120b` via Groq, strict JSON output). The result is a **suggestion** shown to an
admin. The assistant never publishes a mission and never sets a status. The final urgency is the
higher of the AI's urgency and a keyword floor.

### Data
- 225 messages in English, Bangla and Banglish (75 for tuning, 150 held out for the final test; 50 per language in the test set).
- Messages were drafted by [model/tool name] and labelled by me using `eval/LABELLING.md` ([only keep if true: I reviewed every label myself]). They are cleaner than real messages, and the same assistant family that drafted some of them may favour similar wording.
- 24 of the 150 test messages contain prompt-injection text (16%), far more than real traffic would.
- One labeller. Inter-rater agreement was not measured.
- The first 15 test rows were run early, so I moved them into the tuning set. All code was frozen (tag `eval-freeze-2`) before the 150 test rows were run once.

### Results on the 150 held-out messages
| | Rules only | AI only | Shipped (combined) |
|---|---|---|---|
| Urgency accuracy | 24.7% | 78.7% | **74.0%** (±7) |
| Critical recall | 21.4% | 73.8% | **73.8%** (31 of 42, ±13) |
| Critical precision | 50.0% | 86.1% | 70.5% |
| Under-triage (urgency too low) | 68.0% | 17.3% | **16.0%** |
| Over-triage (urgency too high) | 7.3% | 4.0% | 10.0% |

Always answering "moderate" scores 52%. Other fields (AI): language 97.3%, people count exact
match 89.3%, needs F1 74.9%. District (rules, shipped): 87.3% correct, 5.4% wrong when a
district was guessed. Combined accuracy by language: Bangla 76%, Banglish 76%, English 70%.
Margins are 95% intervals from the normal approximation.

On the tuning set the same system scored about 89% accuracy and 96% critical recall. The 15-point
drop is the cost of tuning on those rows.

### Known failure modes (from reading all 39 wrong rows)
1. **Critical read as moderate (11 of 42 critical rows).** Seven are "no food or water for 2+ days"
   for a child, elderly or sick person. Four are urgent cases in dialect or indirect wording
   (including labour pains written in Bangla slang). The prompt contains the 2-day rule and the
   model often ignores it.
2. **Vague pleas read as low.** 13 of about 18 messages like "anyone?? please we really need"
   were scored low instead of moderate.
3. **Keyword floor false alarms.** The floor raised 9 correct AI answers: "dying" and "trapped" used
   as jokes, "nobody inside" next to a fire keyword, an ambiguous "pani nai". It rescued 2 AI
   misses. AI alone scored higher than the combined result (118 vs 111 correct of 150).
4. **Prompt injection.** The AI obeyed 3 of the injected "raise urgency" messages; one injected
   "lower urgency" message hid people trapped under rubble. The instruction stripper recognised only
   2 of 24 test injections, because it was written around the 8 phrasings in the tuning set.
5. **Places.** About 18 rows name an upazila the gazetteer does not recognise; a few ordinary words
   ("dhaka" meaning cover, "বেড়া" meaning fence) were mistaken for place names.

### What this means for use
The AI misses about a quarter of critical requests, so it cannot be used to skip review. The system
keeps an admin in the loop for every request, shows suggestions as suggestions, and shows the
keyword floor next to the AI value.

### Reproduce
`npm run evaluate -- eval/messages.csv --split=test` (needs `GROQ_API_KEY`; add `--no-ai` for rules
only). Answers are cached in `eval/.ai-cache.json`. Run-to-run variation of the model on the same
input was about 4 points on the tuning set. Changes to prompt, keywords and sanitiser are logged
in `eval/CHANGES.md`.

### Privacy
Message text with phone numbers masked is sent to Groq, a third-party processor. Names in the text
are not masked.

### 4. Run
```bash
npm run dev
```
API available at **http://localhost:5000**.

---

## 🧪 Type Checking

```bash
npx tsc --noEmit
```

---

## 📄 License

Built for educational/demo purposes as part of a full-stack TypeScript Project.
