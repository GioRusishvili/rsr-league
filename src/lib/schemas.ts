/**
 * Zod schemas for every data file under data/.
 * Shape checks live here; cross-file checks (unknown team ids, duplicates,
 * half1 + half2 = total, ...) live in validate.ts.
 */
import { z } from 'zod';

/** ISO date, e.g. 2026-12-13. Quote it in YAML so it stays a string. */
const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must look like "2026-12-13"')
  .refine((s) => !Number.isNaN(Date.parse(s + 'T00:00:00Z')), 'not a real date');

const time = z.string().regex(/^\d{2}:\d{2}$/, 'time must look like "13:00"');

export const teamIdPattern = /^t-[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const teamId = z
  .string()
  .regex(teamIdPattern, 'team id must look like "t-integraciebi" (lowercase latin, digits, dashes)');

// ---------- data/config.yaml ----------

export const leagueConfigSchema = z.strictObject({
  /** Folder name and URL segment, e.g. "II". */
  id: z.string().regex(/^[A-Za-z0-9-]+$/, 'league id: latin letters, digits, dashes'),
  /** Georgian display name, e.g. "II ლიგა". */
  name: z.string().min(1),
  /** Sort order on the site (smaller = higher league). */
  order: z.number().int(),
  /** Default start time of this league's tours. */
  time: time.optional(),
});

export const configSchema = z.strictObject({
  /** Number of the current championship, e.g. 71. */
  current: z.number().int().positive(),
  leagues: z.array(leagueConfigSchema).min(1),
});

// ---------- championships/<n>/championship.yaml ----------

export const championshipSchema = z.strictObject({
  number: z.number().int().positive(),
  /** Georgian season label, e.g. "შემოდგომა 2026". */
  season: z.string().min(1),
  /** Default venue for all tours. */
  venue: z.string().min(1),
  /** League ids taking part (must exist in config.yaml). */
  leagues: z.array(z.string()).min(1),
});

// ---------- championships/<n>/leagues/<id>/league.yaml ----------

export const tourInfoSchema = z.strictObject({
  n: z.number().int().positive(),
  /** null / missing = date not known yet. */
  date: isoDate.nullable().optional(),
  /** Overrides the league default time. */
  time: time.optional(),
  /** Overrides the championship venue. */
  venue: z.string().min(1).optional(),
  hosts: z.array(z.string().min(1)).default([]),
  authors: z.array(z.string().min(1)).default([]),
});

export const leagueFileSchema = z.strictObject({
  /** Number of teams that go up. 0 = no line drawn. */
  promote: z.number().int().min(0),
  /** Number of teams that go down. 0 = no line drawn. */
  relegate: z.number().int().min(0),
  tours: z.array(tourInfoSchema),
});

// ---------- teams.csv ----------

export const teamRowSchema = z.object({
  id: teamId,
  name: z.string().min(1, 'name is empty'),
  captain: z.string(),
  aliases: z.string(),
});

// ---------- tour-NN.csv ----------

const half = z
  .string()
  .transform((s, ctx) => {
    if (s === '') return null;
    if (!/^\d+$/.test(s)) {
      ctx.addIssue({ code: 'custom', message: `"${s}" is not a whole number` });
      return z.NEVER;
    }
    return Number(s);
  })
  .pipe(z.number().int().min(0).max(12, 'a half is scored 0–12').nullable());

export const tourRowSchema = z.object({
  team_id: teamId,
  half1: half,
  half2: half,
  total: z
    .string()
    .regex(/^\d+$/, 'total must be a whole number')
    .transform(Number)
    .pipe(z.number().int().min(0).max(24, 'a tour total is 0–24')),
  /** Optional column. "1" = guest team, shown in tour results but not in the league table. */
  guest: z
    .enum(['', '0', '1'], { message: 'guest must be empty, 0 or 1' })
    .optional()
    .transform((g) => g === '1'),
});

export type LeagueConfig = z.infer<typeof leagueConfigSchema>;
export type SiteConfig = z.infer<typeof configSchema>;
export type ChampionshipFile = z.infer<typeof championshipSchema>;
export type TourInfoFile = z.infer<typeof tourInfoSchema>;
export type LeagueFile = z.infer<typeof leagueFileSchema>;

/** Turn Zod issues into readable lines: "tours.2.date: date must look like ..." */
export function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((i) => {
    const path = i.path.length ? i.path.join('.') + ': ' : '';
    return path + i.message;
  });
}
