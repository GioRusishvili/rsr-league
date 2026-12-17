/**
 * League standings: one pure module, no I/O.
 *
 * Rules
 * 1. A tour counts once it has at least one (non-guest) result row.
 * 2. Roster = every team with a row in any counted tour. A roster team with no
 *    row for a counted tour gets that tour's lowest total among the teams that
 *    played it (guests excluded), marked as substituted. This also covers
 *    teams that joined late.
 * 3. Total = sum over counted tours.
 * 4. Sort by total, descending. Equal totals share a place ("5–9"). The
 *    official tie-break is unknown, so none is applied; pass `tieBreak` to add
 *    one later (see tieBreakFromOrder for a published official order).
 * 5. Promotion / relegation zones come from league.yaml; 0 draws no line.
 */

export interface StandingsTourInput {
  n: number;
  results: ReadonlyArray<{ teamId: string; total: number; guest?: boolean }> | null;
}

/** Negative: a above b. Positive: b above a. 0: still tied. */
export type TieBreak = (a: StandingsRow, b: StandingsRow) => number;

export interface StandingsOptions {
  promote?: number;
  relegate?: number;
  /** Official tie-break. Teams it separates get separate places. */
  tieBreak?: TieBreak;
  /**
   * Order of still-tied teams on screen only (e.g. alphabetical).
   * Does not change places. Defaults to team id.
   */
  displayOrder?: (aId: string, bId: string) => number;
}

export interface Cell {
  value: number;
  /** true = team missed this tour, value is the tour minimum. */
  substituted: boolean;
}

export type Zone = 'promote' | 'relegate' | null;

export interface StandingsRow {
  teamId: string;
  /** One entry per input tour, in the same order. null = tour not counted (not played yet). */
  cells: (Cell | null)[];
  total: number;
  /** Shared place range; from === to when the place is not shared. */
  place: { from: number; to: number };
  zone: Zone;
  /**
   * true when the team's shared place straddles a zone line, so the data
   * alone cannot tell which side it is on.
   */
  zoneUndecided: boolean;
}

export interface Standings {
  /** Tour numbers that count. */
  countedTours: number[];
  rows: StandingsRow[];
  /** Draw a promotion line after this many rows (null = no line). */
  promoteLineAfter: number | null;
  /** Draw a relegation line after this many rows (null = no line). */
  relegateLineAfter: number | null;
  /** Lowest total of each counted tour (the substitute value), by tour number. */
  tourMinimum: Map<number, number>;
}

export function isCounted(tour: StandingsTourInput): boolean {
  return (tour.results ?? []).some((r) => !r.guest);
}

export function computeStandings(tours: StandingsTourInput[], opts: StandingsOptions = {}): Standings {
  const counted = tours.filter(isCounted);
  const countedSet = new Set(counted.map((t) => t.n));

  // Roster: every non-guest team in any counted tour, in first-seen order.
  const roster: string[] = [];
  const inRoster = new Set<string>();
  for (const t of counted) {
    for (const r of t.results!) {
      if (!r.guest && !inRoster.has(r.teamId)) {
        inRoster.add(r.teamId);
        roster.push(r.teamId);
      }
    }
  }

  const tourMinimum = new Map<number, number>();
  const byTour = new Map<number, Map<string, number>>();
  for (const t of counted) {
    const m = new Map<string, number>();
    for (const r of t.results!) if (!r.guest) m.set(r.teamId, r.total);
    byTour.set(t.n, m);
    tourMinimum.set(t.n, Math.min(...m.values()));
  }

  const rows: StandingsRow[] = roster.map((teamId) => {
    const cells = tours.map((t): Cell | null => {
      if (!countedSet.has(t.n)) return null;
      const v = byTour.get(t.n)!.get(teamId);
      return v === undefined ? { value: tourMinimum.get(t.n)!, substituted: true } : { value: v, substituted: false };
    });
    const total = cells.reduce((s, c) => s + (c?.value ?? 0), 0);
    return { teamId, cells, total, place: { from: 0, to: 0 }, zone: null, zoneUndecided: false };
  });

  const tieBreak = opts.tieBreak ?? (() => 0);
  const display = opts.displayOrder ?? ((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  rows.sort((a, b) => b.total - a.total || tieBreak(a, b) || display(a.teamId, b.teamId));

  assignPlaces(rows, tieBreak);

  const promote = Math.min(opts.promote ?? 0, rows.length);
  const relegate = Math.min(opts.relegate ?? 0, rows.length);
  const relegateFrom = rows.length - relegate; // first relegated row index
  rows.forEach((row, i) => {
    if (promote > 0 && i < promote) row.zone = 'promote';
    if (relegate > 0 && i >= relegateFrom) row.zone = 'relegate';
    const straddles = (line: number) => row.place.from <= line && row.place.to > line;
    row.zoneUndecided = (promote > 0 && straddles(promote)) || (relegate > 0 && straddles(relegateFrom));
  });

  return {
    countedTours: counted.map((t) => t.n),
    rows,
    promoteLineAfter: promote > 0 ? promote : null,
    relegateLineAfter: relegate > 0 ? relegateFrom : null,
    tourMinimum,
  };
}

/** Rows must already be sorted. Equal total and tieBreak === 0 share a place. */
function assignPlaces(rows: StandingsRow[], tieBreak: TieBreak) {
  let start = 0;
  while (start < rows.length) {
    let end = start;
    while (
      end + 1 < rows.length &&
      rows[end + 1].total === rows[start].total &&
      tieBreak(rows[start], rows[end + 1]) === 0
    ) {
      end++;
    }
    for (let i = start; i <= end; i++) rows[i].place = { from: start + 1, to: end + 1 };
    start = end + 1;
  }
}

/**
 * Tie-break from a published official order (list of team ids, best first).
 * Teams missing from the list stay tied with each other.
 */
export function tieBreakFromOrder(order: string[]): TieBreak {
  const pos = new Map(order.map((id, i) => [id, i]));
  return (a, b) => {
    const pa = pos.get(a.teamId);
    const pb = pos.get(b.teamId);
    if (pa === undefined || pb === undefined) return 0;
    return pa - pb;
  };
}

/** Rank rows of a single tour by total (shared places). Guests are ranked too. */
export function rankTour<T extends { total: number }>(
  rows: readonly T[],
  displayOrder: (a: T, b: T) => number = () => 0,
): { row: T; place: { from: number; to: number } }[] {
  const sorted = [...rows].sort((a, b) => b.total - a.total || displayOrder(a, b));
  return sorted.map((row) => {
    const from = sorted.findIndex((r) => r.total === row.total) + 1;
    const to = sorted.length - [...sorted].reverse().findIndex((r) => r.total === row.total);
    return { row, place: { from, to } };
  });
}

/** "5–9" for a shared place, "5" otherwise. */
export function formatPlace(place: { from: number; to: number }): string {
  return place.from === place.to ? String(place.from) : `${place.from}–${place.to}`;
}
