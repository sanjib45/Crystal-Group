# Submission Reflection Note

## Why I used AI the way I did
Most performance-review tools bolt on a generic chatbot or a "write my review" button that turns a few buzzwords into hollow corporate prose. Instead, I targeted two real failure modes in monthly check-ins:

1. **Managers often write vague or score-inconsistent feedback** (e.g., scoring Teamwork `2/5` while writing *"doing great"*). The **Comment Assistant** requires the manager to write a real observation first (`10+` chars), then flags score-to-tone mismatches, points out missing specifics, and offers a clearer rewrite in an **Accept / Dismiss** preview—keeping the human fully in control.
2. **Employees struggle to see patterns across isolated monthly comments.** The **Trend Summary** synthesizes up to 6 months of scores and feedback into a concise narrative, strengths, and focus areas, cached by a SHA-256 hash of the employee's reviews so it only regenerates when new or backfilled reviews arrive—with a deterministic rule-based fallback if the free-tier API is rate-limited.

## What I would improve with more time
- **Real Authentication & Per-User RLS:** Migrate from hardcoded credentials to Supabase Auth with `auth.uid()`-scoped Postgres RLS policies.
- **Team-Level Manager Analytics & Bias Detection:** Surface department-wide trends and flag scoring anomalies (e.g., central-tendency bias where every employee is scored `4` across all dimensions).
- **Automated Reminders & Notifications:** Scheduled reminders for managers when employees are still pending review near month-end.
- **Streaming & Automated Test Suite:** Stream AI responses for lower perceived latency and add Playwright E2E + Vitest API integration tests covering duplicate-review `409`s, `403` ownership checks, and AI fallbacks.
