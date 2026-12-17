import type { ReviewAssistOutput, TrendSummaryOutput } from './schemas';

export function buildReviewAssistPrompt(input: {
  outputQuality: number;
  attendance: number;
  teamwork: number;
  draftComment: string;
  department?: string;
  previousReview?: {
    outputQuality: number;
    attendance: number;
    teamwork: number;
    comment: string;
  };
}): string {
  const prevSection = input.previousReview
    ? `Previous month review for context:
- Output Quality: ${input.previousReview.outputQuality}/5
- Attendance: ${input.previousReview.attendance}/5
- Teamwork: ${input.previousReview.teamwork}/5
- Comment: "${input.previousReview.comment}"`
    : 'No previous month review provided.';

  const deptLine = input.department
    ? `Department / function: ${input.department}`
    : 'Department / function: General operations';

  if (!input.draftComment) {
    return `You are a practical HR & operations performance coach helping a manager draft a realistic monthly check-in review from numeric scores.

${deptLine}
Current scores (1-5 scale):
- Output Quality: ${input.outputQuality}/5
- Attendance: ${input.attendance}/5
- Teamwork: ${input.teamwork}/5

${prevSection}

Return ONLY valid JSON matching this exact shape:
{
  "consistency_flags": string[],
  "improved_comment": string,
  "missing_specifics": string[]
}

Rules:
- "consistency_flags": Return [].
- "improved_comment": Write a natural, constructive 2-4 sentence monthly review that accurately reflects all three scores (praising 4-5 dimensions and constructively addressing 1-2 dimensions) with plausible tasks for the department.
- "missing_specifics": Return [].`;
  }

  return `You are a practical HR & engineering performance coach helping a manager write clear, fair, actionable monthly check-in feedback.
Do not invent facts or metrics not implied by the draft.

${deptLine}
Current scores (1-5 scale):
- Output Quality: ${input.outputQuality}/5
- Attendance: ${input.attendance}/5
- Teamwork: ${input.teamwork}/5

Manager's draft comment:
"${input.draftComment}"

${prevSection}

Return ONLY valid JSON matching this exact shape:
{
  "consistency_flags": string[],
  "improved_comment": string,
  "missing_specifics": string[]
}

Rules:
- "consistency_flags": Flag any mismatch between numeric scores and draft tone (e.g., "Teamwork is 2/5, but the draft comment is entirely positive."). Empty array [] if consistent.
- "improved_comment": A concise, constructive, specific rewrite (2-4 sentences) aligned with the scores.
- "missing_specifics": 1-3 short suggestions on concrete details or next-month expectations the manager could add.`;
}

export function buildTrendSummaryPrompt(
  reviews: Array<{
    review_month: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
    comment: string;
  }>
): string {
  const chronological = [...reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );

  const lines = chronological
    .map(
      (r) =>
        `Month ${r.review_month.slice(0, 7)}: Output=${r.output_quality}/5, Attendance=${r.attendance}/5, Teamwork=${r.teamwork}/5 | Comment: "${r.comment}"`
    )
    .join('\n');

  return `You are a supportive performance coach summarizing an employee's recent monthly check-ins (no names or PII).

Recent monthly reviews (chronological):
${lines}

Return ONLY valid JSON matching this exact shape:
{
  "summary": string,
  "strengths": string[],
  "focus_areas": string[]
}

Rules:
- "summary": 3-4 clear sentences describing the trajectory across Output Quality, Attendance, Teamwork, and manager feedback.
- "strengths": 1-2 specific strengths grounded in the reviews.
- "focus_areas": 1-2 concrete focus areas for next month grounded in the reviews.`;
}

export function buildFallbackReviewAssist(input: {
  outputQuality: number;
  attendance: number;
  teamwork: number;
  draftComment: string;
}): ReviewAssistOutput {
  if (!input.draftComment) {
    const parts: string[] = [];
    parts.push(
      input.outputQuality >= 4
        ? 'Delivered strong output quality across assigned tasks this month.'
        : input.outputQuality === 3
          ? 'Met baseline output quality expectations on regular deliverables.'
          : 'Output quality fell below expectations and needs closer review next month.'
    );
    parts.push(
      input.attendance >= 4
        ? 'Maintained reliable attendance and punctual shift check-ins.'
        : input.attendance === 3
          ? 'Attendance was generally steady with minor room for consistency.'
          : 'Attendance and punctuality need immediate improvement.'
    );
    parts.push(
      input.teamwork >= 4
        ? 'Collaborated effectively with teammates across handoffs.'
        : input.teamwork === 3
          ? 'Worked adequately with the team during routine workflows.'
          : 'Teamwork and cross-shift communication require stronger follow-through.'
    );
    return {
      consistency_flags: [],
      improved_comment: parts.join(' '),
      missing_specifics: [],
    };
  }

  const flags: string[] = [];
  const lower = input.draftComment.toLowerCase();
  const hasPositiveOnly =
    /(great|good|excellent|amazing|awesome|solid|perfect)/.test(lower) &&
    !/(improv|late|miss|issue|gap|concern|need|better|delay|friction)/.test(lower);

  if (input.outputQuality <= 2 && hasPositiveOnly) {
    flags.push('Output Quality is 2/5 or below, but the draft reads purely positive.');
  }
  if (input.attendance <= 2 && hasPositiveOnly) {
    flags.push('Attendance is 2/5 or below, but the draft does not mention attendance.');
  }
  if (input.teamwork <= 2 && hasPositiveOnly) {
    flags.push('Teamwork is 2/5 or below, but the draft reads purely positive.');
  }

  const missing: string[] = [];
  if (input.draftComment.length < 50) {
    missing.push('Add at least one concrete example from this month.');
  }
  missing.push('Include one clear expectation or goal for next month.');

  return {
    consistency_flags: flags,
    improved_comment: input.draftComment,
    missing_specifics: missing,
  };
}

export function buildFallbackTrendSummary(
  reviews: Array<{
    review_month: string;
    output_quality: number;
    attendance: number;
    teamwork: number;
  }>
): TrendSummaryOutput {
  const sorted = [...reviews].sort((a, b) =>
    a.review_month.localeCompare(b.review_month)
  );
  const count = sorted.length;
  const avg = (vals: number[]) =>
    (vals.reduce((acc, v) => acc + v, 0) / Math.max(1, vals.length)).toFixed(1);

  const avgOut = Number(avg(sorted.map((r) => r.output_quality)));
  const avgAtt = Number(avg(sorted.map((r) => r.attendance)));
  const avgTeam = Number(avg(sorted.map((r) => r.teamwork)));

  const first = sorted[0];
  const last = sorted[count - 1];
  const arrow = (a: number, b: number) => (b > a ? '↑' : b < a ? '↓' : '→');

  const dims = [
    { label: 'Output Quality', score: avgOut, trend: arrow(first.output_quality, last.output_quality) },
    { label: 'Attendance', score: avgAtt, trend: arrow(first.attendance, last.attendance) },
    { label: 'Teamwork', score: avgTeam, trend: arrow(first.teamwork, last.teamwork) },
  ].sort((a, b) => b.score - a.score);

  const summary = `Across ${count} monthly check-${
    count === 1 ? 'in' : 'ins'
  }, your averages are Output Quality ${avgOut}/5 (${arrow(first.output_quality, last.output_quality)}), Attendance ${avgAtt}/5 (${arrow(first.attendance, last.attendance)}), and Teamwork ${avgTeam}/5 (${arrow(first.teamwork, last.teamwork)}). Live AI insights are temporarily unavailable, so this rule-based summary reflects your recorded score trends.`;

  return {
    summary,
    strengths: [`Strongest average in ${dims[0].label} (${dims[0].score}/5 ${dims[0].trend}).`],
    focus_areas: [
      dims[2].score < 4
        ? `Focus on raising ${dims[2].label} (currently averaging ${dims[2].score}/5 ${dims[2].trend}).`
        : `Maintain your high baseline in ${dims[2].label} (${dims[2].score}/5 ${dims[2].trend}).`,
    ],
  };
}
