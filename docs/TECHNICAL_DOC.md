# Crystal People · Team Pulse & Performance — Technical Document

## 1. System Overview & Architecture
Crystal People is an internal monthly performance check-in application for a 20-employee team, built with **Next.js 16 (App Router, TypeScript)**, **Supabase (Postgres)**, **Google Gemini (`gemini-3.5-flash-lite`)**, **Tailwind CSS**, and **Framer Motion**.

All database queries, session signing, and AI calls execute strictly on the server inside Next.js Route Handlers. The browser never communicates with Supabase or Gemini directly, keeping `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `SESSION_SECRET` server-only.

```mermaid
flowchart LR
  Browser["Browser (React 19 + Framer Motion)"] -->|Signed httpOnly Cookie| Proxy["proxy.ts (Role Guard)"]
  Proxy --> Pages["/login, /manager, /employee"]
  Browser -->|JSON| API["Next.js API Routes (/api/*)"]
  API -->|Service Role Key| DB[("Supabase Postgres")]
  API -->|Scores + Comments Only| Gemini["Gemini 3.5 Flash Lite"]
```

---

## 2. Project Structure
```text
crystal-people/
├── app/
│   ├── login/page.tsx               # Split-screen login, last-username memory, live demo drawer
│   ├── manager/page.tsx             # Manager portal shell (server-checked session)
│   ├── employee/page.tsx            # Employee portal shell (server-checked session)
│   └── api/
│       ├── login/route.ts           # POST credential check + signed httpOnly cookie
│       ├── logout/route.ts          # POST clears cp_session cookie
│       ├── demo-status/route.ts     # GET live non-PII demo profile badges
│       ├── team/route.ts            # GET 20-employee roster + reviewed months (Manager)
│       ├── reviews/route.ts         # GET/POST monthly reviews with 409/400/403 guards
│       └── ai/
│           ├── review-assist/route.ts   # POST Gemini comment drafting & consistency check
│           └── trend-summary/route.ts   # GET 6-month Gemini summary + SHA-256 cache
├── components/
│   ├── MotionProvider.tsx           # Framer Motion <MotionConfig reducedMotion="user">
│   ├── ConfirmModal.tsx             # React Portal (document.body) confirmation modal
│   ├── LogoutButton.tsx             # Sign out trigger + confirmation modal
│   ├── ManagerDashboard.tsx         # Search, All/Pending/Done filters, mobile tab switcher
│   ├── ReviewForm.tsx               # 1-5 selectors, AI preview, Submit confirmation modal
│   ├── EmployeeDashboard.tsx        # 4-card KPI strip, AI Insights, TrendChart, Timeline
│   ├── AIInsightCard.tsx            # Cached/live Gemini summary + rule-based fallback
│   ├── TrendChart.tsx               # Recharts multi-line progression chart
│   ├── Timeline.tsx                 # Review cards sorted by review_month DESC
│   └── ScoreBar.tsx                 # Animated 1-5 dimension bar
├── lib/
│   ├── users.ts                     # Server-only credential store (21 users)
│   ├── session.ts                   # jose HS256 JWT sign/verify + getSession()
│   ├── supabase.ts                  # Server-only Supabase admin client
│   ├── schemas.ts                   # Zod v4 validation & UTC YYYY-MM helpers
│   ├── gemini.ts                    # 10s timeout + 1 retry + Zod JSON validation
│   └── prompts.ts                   # PII-free prompts & deterministic fallbacks
├── scripts/
│   └── e2e.mjs                      # 31-check end-to-end test suite (`npm test`)
├── supabase/
│   ├── schema.sql                   # Tables, constraints, indexes, RLS, service_role grants
│   └── seed.sql                     # 1 manager + 20 employees + 70 seeded reviews
└── proxy.ts                         # Next.js 16 route protection & role redirects
```

---

## 3. Database Schema & Security Posture (Supabase Postgres)
Defined in `supabase/schema.sql`:

| Table | Key Columns | Constraints & Indexes |
| :--- | :--- | :--- |
| **`public.users`** | `id` (text PK), `name`, `username` (unique), `role`, `department` | `role IN ('manager', 'employee')` |
| **`public.reviews`** | `id` (uuid PK), `employee_id` (FK), `reviewer_id` (FK), `review_month` (date), `output_quality`, `attendance`, `teamwork`, `comment`, `created_at` | `CHECK (extract(day from review_month) = 1)`, scores `1–5`, `char_length(trim(comment)) >= 10`, `UNIQUE (employee_id, review_month)`, index `(employee_id, review_month DESC)` |
| **`public.ai_summaries`** | `employee_id` (PK, FK), `reviews_hash`, `summary_json` (`jsonb`), `created_at` | Caches Gemini 6-month trend summary by SHA-256 hash |

- **RLS Posture:** Row Level Security is enabled on all 3 tables with **zero public policies** (deny-all for `anon`). Explicit `GRANT USAGE ON SCHEMA public` and table privileges are granted to `service_role`, which the Next.js server uses exclusively.

---

## 4. Authentication & Login Credentials

### Auth Flow
1. `POST /api/login` validates credentials against server-only `lib/users.ts` and sets an `httpOnly`, `sameSite=lax` cookie (`cp_session`) signed with HS256 (`jose`, `SESSION_SECRET`).
2. `proxy.ts` enforces route access: `/` redirects by role, `/manager` requires `manager`, `/employee` requires `employee`.
3. `/login` remembers only the last signed-in `username` in `localStorage` (`cp_last_username`, never the password) and fetches live non-PII badges from `GET /api/demo-status`.

### Demo Login Credentials
All 21 accounts use password: **`password123`**

| Role | Name | Username | Password | Department | Seeded Profile |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Manager** | Priya Nair | `priya.nair` | `password123` | Operations Leadership | Reviews all 20 employees |
| **Employee** | Aarav Mehta | `aarav.mehta` | `password123` | Cold Chain Ops | Improving trend (6 reviews) |
| **Employee** | Rohan Kulkarni | `rohan.kulkarni` | `password123` | Logistics | Declining trend + Sep gap |
| **Employee** | Sneha Iyer | `sneha.iyer` | `password123` | Quality Assurance | Steady performer |
| **Employee** | Vikram Joshi | `vikram.joshi` | `password123` | Engineering | Pending Dec 2026 |
| **Employee** | Harsh Vardhan | `harsh.vardhan` | `password123` | Cold Chain Ops | Starts with 0 reviews (empty state) |

*(Remaining employees `emp-05` to `emp-19` also use `firstname.lastname` and `password123`; see `lib/users.ts`.)*

---

## 5. API Endpoints Reference

| Endpoint | Auth / Role | Purpose & Key Status Codes |
| :--- | :--- | :--- |
| `POST /api/login` | Public | Validates username/password; sets `cp_session` (`200`, `400`, `401`) |
| `POST /api/logout` | Public | Clears `cp_session` cookie (`200`) |
| `GET /api/demo-status` | Public | Live non-PII status tags for demo login cards (`200`) |
| `GET /api/team` | Manager | Returns 20 employees + `reviewedMonths` + `reviewedThisMonth` (`200`, `401`, `403`) |
| `GET /api/reviews` | Manager / Employee | Employee sees own only (`403` on other ID); Manager queries `?employeeId=` (`200`, `400`, `401`, `403`) |
| `POST /api/reviews` | Manager | Zod validation, UTC `YYYY-MM` future check (`400`), duplicate pre-check + Postgres `23505` catch (`409`, `201`) |
| `POST /api/ai/review-assist` | Manager | Dual-mode Gemini assistant: drafts from scores when empty, or checks consistency + refines draft (`200`, `401`, `403`) |
| `GET /api/ai/trend-summary` | Manager / Employee | 6-month Gemini summary cached in `ai_summaries` via SHA-256 of sorted `(id, created_at)` (`200`, `401`, `403`) |

---

## 6. AI Design & Reliability
- **Model:** Google Gemini `gemini-3.5-flash-lite` (`responseMimeType: 'application/json'`).
- **Privacy:** Only numeric scores, department context, and comment text are sent—never names, usernames, or IDs.
- **Fault Tolerance:** Every Gemini call enforces a **10-second timeout + 1 retry** and **Zod schema validation**. If Gemini fails or is rate-limited, both AI endpoints return deterministic rule-based fallbacks without blocking review submission or timeline viewing.

---

## 7. UX, Motion & Mobile Architecture
- **Glacier Light Theme & Motion:** Wrapped in `<MotionConfig reducedMotion="user">` (`components/MotionProvider.tsx`) with animated `ScoreBar` fills, spring-tactile `1–5` buttons, and `AnimatePresence` previews/toasts.
- **Portal Confirmation Modals:** `ConfirmModal` renders via `createPortal(..., document.body)` so **Submit Review** (with score summary + lock warning) and **Sign out** always center in the viewport regardless of `backdrop-filter` headers, supporting `Escape` and backdrop click.
- **Mobile Responsiveness:** `< lg` screens use a sliding **Team Roster | Review Form** tab bar (auto-switching to the form on employee tap), a compact single-row header, full-width form action buttons, and a `2×2` KPI summary grid.

---

## 8. Verification & Testing
- `npm run lint` — ESLint (`0` errors, `0` warnings)
- `npm run build` — Next.js 16 production build (`0` warnings, exit code `0`)
- `npm test` — Runs `scripts/e2e.mjs` (**31/31** automated checks covering unauth redirects, `401`/`403`/`409`/`400` guards, login/logout, and live Gemini responses)

---

## 9. Known Limitations (Prototype Trade-offs)
- Hardcoded credential store in `lib/users.ts` instead of Supabase Auth (`auth.uid()`).
- Deny-all RLS relies on the Next.js server layer rather than per-user Postgres RLS policies.
- Submitted monthly reviews are immutable (by design for this prototype; edit/delete flows are omitted).
