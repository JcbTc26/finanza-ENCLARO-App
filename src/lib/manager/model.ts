/*
 * FM-02 domain model. Pure TypeScript: no React, no storage, no clock.
 * Money is integer euro cents; an unknown amount is null, never zero; months
 * are `YYYY-MM` and there are no payment dates. See docs/FM-01-DATA-MODEL.md.
 */
import { z } from 'zod';
import { MAX_CENTS } from '../questionnaire/money';

export const SCHEMA_VERSION = 1;
/** Version of the consent text the person accepted. */
export const CONSENT_VERSION = 1;

/** Kinds are never mixed: savings and debt payments are not consumption. */
export const kinds = ['income', 'expense', 'saving', 'debt'] as const;
export type Kind = (typeof kinds)[number];

export const frequencies = [
  'weekly',
  'fortnightly',
  'monthly',
  'quarterly',
  'halfYearly',
  'yearly',
  'pays14',
  'once',
] as const;
export type Frequency = (typeof frequencies)[number];

export const limits = {
  concept: 80,
  category: 40,
  lines: 500,
  records: 20_000,
} as const;

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const calendarMonth = z.number().int().min(1).max(12);
const cents = z.number().int().min(0).max(MAX_CENTS);
const id = z.string().min(1).max(64);

const lineSchema = z.strictObject({
  id,
  kind: z.enum(kinds),
  concept: z.string().trim().min(1).max(limits.concept),
  amount: cents.nullable(),
  frequency: z.enum(frequencies),
  /** First month the line counts. */
  from: month,
  endsIn: month.optional(),
  /** First payment month of a quarterly, half-yearly or yearly line. */
  payMonth: calendarMonth.optional(),
  /** Months of the two extra payments of a 14-payment salary. */
  extraMonths: z.array(calendarMonth).max(2).optional(),
  /** Month of a one-off movement. */
  onceIn: month.optional(),
  varies: z.boolean().optional(),
  investment: z.boolean().optional(),
  category: z.string().trim().max(limits.category).optional(),
});
export type Line = z.infer<typeof lineSchema>;

const recordSchema = z.strictObject({
  lineId: id,
  month,
  /** Present only when this month differs; null means unknown. */
  planned: cents.nullable().optional(),
  /** Only what the person typed or confirmed. */
  actual: cents.optional(),
});
export type MonthRecord = z.infer<typeof recordSchema>;

export const datasetSchema = z
  .strictObject({
    schemaVersion: z.literal(SCHEMA_VERSION),
    settings: z.strictObject({
      scope: z.enum(['personal', 'household']),
      consent: z.strictObject({
        version: z.number().int().min(1),
        givenAt: z.string().max(40),
      }),
      lastBackupAt: z.string().max(40).nullable(),
    }),
    lines: z.array(lineSchema).max(limits.lines),
    records: z.array(recordSchema).max(limits.records),
  })
  .superRefine((data, context) => {
    const ids = new Set(data.lines.map((line) => line.id));
    const keys = new Set(data.records.map((r) => `${r.lineId}|${r.month}`));
    if (
      ids.size !== data.lines.length ||
      keys.size !== data.records.length ||
      data.records.some((r) => !ids.has(r.lineId))
    ) {
      context.addIssue({ code: 'custom', message: 'inconsistent references' });
    }
  });
export type Dataset = z.infer<typeof datasetSchema>;
export type Scope = Dataset['settings']['scope'];
