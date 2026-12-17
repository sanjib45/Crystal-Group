# Crystal People (Lite)

Internal monthly performance check-in tool for a 20-employee team, built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **Supabase (Postgres)**, and **Google Gemini (free tier)**.

---

## Key Features

- **Role-Based Access (Signed `httpOnly` Cookie):**
  - **Manager (`/manager`):** View the 20-employee roster with current-month completion badges (`Reviewed` / `Pending`), score employees `1–5` across **Output Quality**, **Attendance**, and **Teamwork**, write feedback, and inspect past reviews. Duplicate reviews for the same `(employee, month)` and future months are blocked in the UI, API (`409` / `400`), and database (`UNIQUE` constraint).
  - **Employee (`/employee`):** View personal score trends in a Recharts multi-line chart and a chronological timeline sorted by `review_month` (supporting backfilled months and a clean empty state).
- **Meaningful AI Integration (Google Gemini `gemini-3.5-flash-lite`):**
  - **Manager Comment Assistant (`POST /api/ai/review-assist`):** Checks score-to-comment consistency (e.g., flagging a `2/5` score paired with purely positive text), suggests missing specifics, and offers an improved draft via an **Accept / Dismiss** preview—never auto-submitting.
  - **Employee Trend Summary (`GET /api/ai/trend-summary`):** Synthesizes up to 6 months of scores and comments into a 3–4 sentence narrative, key strengths, and next-month focus areas. Cached in `ai_summaries` using a SHA-256 hash of sorted review IDs + timestamps, with a deterministic rule-based fallback if Gemini is rate-limited or unavailable.

---

## Tech Stack

- **Frontend / Server:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Recharts
- **Database:** Supabase (Postgres) via `@supabase/supabase-js` (server-side only)
- **Auth & Validation:** `jose` (HS256 signed `httpOnly` session cookie), `zod`
- **AI:** `@google/generative-ai` (`gemini-3.5-flash-lite`) with 10s timeout, 1 retry, and Zod output validation

---

## Demo Credentials

All accounts use password: `password123`

| Role | Name | Username | Notes |
| :--- | :--- | :--- | :--- |
| **Manager** | Priya Nair | `priya.nair` | Reviews all 20 employees |
| **Employee (Improving)** | Aarav Mehta | `aarav.mehta` | 6 months of improving scores |
| **Employee (Declining + Gap)** | Rohan Kulkarni | `rohan.kulkarni` | Declining trend with Sep 2026 gap |
| **Employee (Empty State)** | Harsh Vardhan | `harsh.vardhan` | 0 reviews (tests empty state) |

*(All 20 employees follow the `firstname.lastname` username pattern listed in `supabase/seed.sql`.)*

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and fill in your keys:
   ```env
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
   GEMINI_API_KEY=your-gemini-api-key
   SESSION_SECRET=replace-with-a-32-plus-char-random-secret
   ```

3. **Initialize Supabase:**
   Run `supabase/schema.sql` and then `supabase/seed.sql` in your Supabase SQL Editor.

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) (redirects to `/login`).

---

## Verification Commands

```bash
npm run lint
npm run build
```
