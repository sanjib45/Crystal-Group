# Crystal People (Lite) — One-Page Technical Document

## 1. Architecture Overview
Crystal People (Lite) uses a **server-mediated Next.js App Router** architecture. The browser never communicates with Supabase or Google Gemini directly—all database queries, authorization checks, and AI calls execute inside Next.js Route Handlers so secrets (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `SESSION_SECRET`) remain strictly server-side.

```mermaid
flowchart LR
  Browser["Browser (React UI)"] -->|Signed httpOnly Cookie| MW["middleware.ts (Role Guard)"]
  MW --> Pages["/manager & /employee"]
  Browser -->|JSON| API["Next.js API Routes (/api/*)"]
  API -->|Service Role Key| DB[("Supabase Postgres")]
  API -->|Scores + Comments Only| Gemini["Gemini 2.5 Flash"]
```

## 2. Database Schema (Supabase Postgres)
Defined in `supabase/schema.sql`:
- **`public.users`**: `id` (text PK, matching `lib/users.ts`), `name`, `username` (unique), `role` (`manager` | `employee`), `department`.
- **`public.reviews`**: `id` (uuid PK), `employee_id` (FK → `users`), `reviewer_id` (FK → `users`), `review_month` (`date`, `CHECK (extract(day from review_month) = 1)`), `output_quality`, `attendance`, `teamwork` (`smallint`, `CHECK (1–5)`), `comment` (`>= 10` trimmed chars), `created_at`.
  - **Integrity:** `UNIQUE (employee_id, review_month)` + index on `(employee_id, review_month DESC)`.
- **`public.ai_summaries`**: `employee_id` (PK, FK → `users`), `reviews_hash` (SHA-256), `summary_json` (`jsonb`), `created_at`.

## 3. AI Flow & Reliability
1. **Manager Comment Assistant (`POST /api/ai/review-assist`)**:
   - Requires a `10+` character manager draft plus the 3 numeric scores (and optional previous review).
   - Prompts Gemini to return strict JSON (`consistency_flags`, `improved_comment`, `missing_specifics`) validated by Zod.
   - Presented in an **Accept / Dismiss** preview card; never auto-submits.
2. **Employee Trend Summary (`GET /api/ai/trend-summary`)**:
   - Computes a SHA-256 hash of sorted `(review_id, created_at)` pairs for the employee. If `ai_summaries.reviews_hash` matches, returns the cached JSON (`0` Gemini calls).
   - Otherwise sends the last 6 months of **scores and comments only** (no names/PII) to Gemini and caches the validated result.
3. **Resilience:** Both endpoints enforce a **10-second timeout + 1 retry** and fall back to deterministic rule-based heuristics if Gemini is rate-limited or unreachable.

## 4. Security Decisions
- **Signed `httpOnly` Cookie:** `POST /api/login` verifies credentials against server-only `lib/users.ts` and issues an HS256 JWT (`jose`) in an `httpOnly`, `sameSite=lax` cookie.
- **Defense-in-Depth Authz:** `middleware.ts` gates `/manager` and `/employee` by role; every API route re-verifies `getSession()` and enforces ownership (employees receive `403` if querying another employee's `employeeId`).
- **RLS Posture:** Row Level Security is enabled on all 3 tables with **no public policies** (deny-all for `anon`), ensuring zero direct client access.
- **Timezone-Safe Month Validation:** UI sends `YYYY-MM`, normalized to `YYYY-MM-01` on the server and compared against UTC `YYYY-MM` to block future months.

## 5. Known Limitations (Prototype Trade-offs)
- Hardcoded credential store in `lib/users.ts` instead of Supabase Auth (`auth.uid()`).
- Deny-all RLS relies on the Next.js server layer rather than per-user Postgres RLS policies.
- Google Gemini free-tier rate limits may trigger the rule-based fallback under heavy burst traffic.
