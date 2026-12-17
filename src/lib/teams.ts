import type { Team } from './types';

/** Normalise a team name for matching: case, quotes, asterisks and spacing do not matter. */
export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[*"'„“”«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Every normalised name (current name + aliases) a team can be found by. */
export function teamKeys(team: Team): string[] {
  return [team.name, ...team.aliases].map(normalizeName);
}

/**
 * Find teams whose name or alias matches exactly after normalisation.
 * Returns all matches so callers can detect ambiguity; never guesses.
 */
export function findTeamsByName(teams: Iterable<Team>, name: string): Team[] {
  const key = normalizeName(name);
  const out: Team[] = [];
  for (const t of teams) if (teamKeys(t).includes(key)) out.push(t);
  return out;
}
