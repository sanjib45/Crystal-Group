import { z } from 'zod';

export const YYYY_MM_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;

export function getCurrentUtcMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function normalizeReviewMonth(yyyyMm: string): string {
  return `${yyyyMm}-01`;
}

export function toYearMonth(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export const scoreSchema = z
  .number({ message: 'Score must be a number' })
  .int('Score must be a whole number')
  .min(1, 'Score must be between 1 and 5')
  .max(5, 'Score must be between 1 and 5');

export const reviewMonthSchema = z
  .string()
  .regex(YYYY_MM_REGEX, 'Month must be in YYYY-MM format')
  .refine((val) => val <= getCurrentUtcMonth(), {
    message: 'Future months cannot be reviewed',
  });

export const createReviewSchema = z.object({
  employeeId: z.string().trim().min(1, 'Employee is required'),
  reviewMonth: reviewMonthSchema,
  outputQuality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  comment: z
    .string()
    .trim()
    .min(10, 'Comment must be at least 10 characters')
    .max(2000, 'Comment must be 2000 characters or fewer'),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;

export interface ReviewRecord {
  id: string;
  employee_id: string;
  reviewer_id: string;
  review_month: string;
  output_quality: number;
  attendance: number;
  teamwork: number;
  comment: string;
  created_at: string;
}

export interface TeamMemberSummary {
  id: string;
  name: string;
  username: string;
  department: string;
  reviewedMonths: string[];
  reviewedThisMonth: boolean;
}

export const reviewAssistRequestSchema = z.object({
  outputQuality: scoreSchema,
  attendance: scoreSchema,
  teamwork: scoreSchema,
  draftComment: z
    .string()
    .trim()
    .min(10, 'Write at least 10 characters before asking AI to improve it')
    .max(2000),
  previousReview: z
    .object({
      outputQuality: scoreSchema,
      attendance: scoreSchema,
      teamwork: scoreSchema,
      comment: z.string().max(2000),
    })
    .optional(),
});

export const reviewAssistResponseSchema = z.object({
  consistency_flags: z.array(z.string()).max(4),
  improved_comment: z.string().min(10),
  missing_specifics: z.array(z.string()).max(4),
});

export type ReviewAssistOutput = z.infer<typeof reviewAssistResponseSchema>;

export const trendSummaryResponseSchema = z.object({
  summary: z.string().min(20),
  strengths: z.array(z.string()).min(1).max(2),
  focus_areas: z.array(z.string()).min(1).max(2),
});

export type TrendSummaryOutput = z.infer<typeof trendSummaryResponseSchema>;

