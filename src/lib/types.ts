/** Validated, ready-to-use data. Produced by buildDataset() in validate.ts. */

export interface Team {
  id: string;
  name: string;
  captain: string | null;
  aliases: string[];
}

export interface TourResultRow {
  teamId: string;
  /** null when only the tour total was published. */
  half1: number | null;
  half2: number | null;
  total: number;
  /** Guest teams appear in tour results but not in the league table. */
  guest: boolean;
}

export interface Tour {
  n: number;
  /** ISO date or null when unknown. */
  date: string | null;
  /** Start time, falls back to the league default; null when unknown. */
  time: string | null;
  venue: string;
  hosts: string[];
  authors: string[];
  /** null = no results file yet. An empty array also means "not played yet". */
  results: TourResultRow[] | null;
}

export interface League {
  id: string;
  name: string;
  order: number;
  promote: number;
  relegate: number;
  tours: Tour[];
}

export interface Championship {
  number: number;
  season: string;
  venue: string;
  /** Sorted by league order. */
  leagues: League[];
}

export interface LeagueInfo {
  id: string;
  name: string;
  order: number;
  time: string | null;
}

export interface Dataset {
  current: number;
  leagues: LeagueInfo[];
  teams: Map<string, Team>;
  championships: Map<number, Championship>;
}
