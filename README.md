# Crystal People · Team Pulse & Performance

Internal monthly performance check-in tool for a 20-employee team, built with **Next.js 16 (App Router, TypeScript, Tailwind CSS)**, **Framer Motion**, **Supabase (Postgres)**, and **Google Gemini (`gemini-3.5-flash-lite`)**.

---

## Key Features

- **Role-Based Access (`proxy.ts` + Signed `httpOnly` Cookie):**
  - **Login (`/login`):** Split-screen Glacier UI with last-username memory, Show/Hide password toggle, and a collapsible Demo Credentials drawer with live status badges (`GET /api/demo-status`).
  - **Manager (`/manager`):** Searchable 20-employee roster with `All / Pending / Done` filter pills, mobile tab switcher, `1–5` tactile score selectors, confirmation modal before submission, and duplicate/future month guards (`409` / `400` + DB `UNIQUE` constraint).
  - **Employee (`/employee`):** 4-card KPI summary strip, Recharts multi-line trend chart, and a chronological timeline sorted by `review_month`.
- **Meaningful AI Integration (Google Gemini `gemini-3.5-flash-lite`):**
  - **Manager Comment Assistant (`POST /api/ai/review-assist`):** Generates a score-aligned review when the draft is empty, or flags score-to-comment mismatches and refines phrasing when text is provided—always via an **Accept / Dismiss** preview.
  - **Employee Trend Summary (`GET /api/ai/trend-summary`):** Synthesizes up to 6 months of scores and comments into a 3–4 sentence narrative, key strengths, and focus areas. Cached in `ai_summaries` via a SHA-256 hash, with a deterministic rule-based fallback if Gemini is unavailable.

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
npm test   # Runs 31-check E2E suite (requires dev/start server at localhost:3000)
```
