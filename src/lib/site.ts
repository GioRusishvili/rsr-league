/** Page-level helpers: turn validated data into what the pages render. */
import { computeStandings, isCounted, type Standings } from './standings';
import type { Championship, Dataset, League, Tour } from './types';

const collator = new Intl.Collator('ka');

export function teamName(data: Dataset, id: string): string {
  return data.teams.get(id)?.name ?? id;
}

/** Standings for a league; tied teams are shown in Georgian alphabetical order. */
export function leagueStandings(data: Dataset, league: League): Standings {
  return computeStandings(league.tours, {
    promote: league.promote,
    relegate: league.relegate,
    displayOrder: (a, b) => collator.compare(teamName(data, a), teamName(data, b)),
  });
}

export function playedTours(league: League): Tour[] {
  return league.tours.filter(isCounted);
}

/** Tours that have a results page (any rows, guests included). */
export function toursWithResults(league: League): Tour[] {
  return league.tours.filter((t) => (t.results?.length ?? 0) > 0);
}

export function compareTeamNames(data: Dataset) {
  return (a: { teamId: string }, b: { teamId: string }) =>
    collator.compare(teamName(data, a.teamId), teamName(data, b.teamId));
}

export interface MatchDay {
  date: string;
  venue: string;
  games: { leagueId: string; leagueName: string; tour: number; time: string | null }[];
}

/** All dated tours of a championship grouped by date, earliest first. */
export function matchDays(champ: Championship): MatchDay[] {
  const byDate = new Map<string, MatchDay>();
  for (const league of champ.leagues) {
    for (const t of league.tours) {
      if (!t.date) continue;
      const day = byDate.get(t.date) ?? { date: t.date, venue: t.venue, games: [] };
      day.games.push({ leagueId: league.id, leagueName: league.name, tour: t.n, time: t.time });
      byDate.set(t.date, day);
    }
  }
  const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  for (const d of days) d.games.sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));
  return days;
}
