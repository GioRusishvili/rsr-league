/**
 * Turns the raw text of every file under data/ into a validated Dataset.
 * Pure: takes a { relativePath: contents } map, so tests can feed it
 * in-memory files. Collects every problem and throws one DataError listing
 * them all, so a bad file fails the build with a clear message.
 */
import { parse as parseYaml } from 'yaml';
import type { z } from 'zod';
import { parseCsv } from './csv';
import {
  championshipSchema,
  configSchema,
  formatIssues,
  leagueFileSchema,
  teamRowSchema,
  tourRowSchema,
} from './schemas';
import { normalizeName } from './teams';
import type { Championship, Dataset, League, Team, Tour, TourResultRow } from './types';

export type RawFiles = Record<string, string>;

export class DataError extends Error {
  constructor(public problems: string[]) {
    super(
      `Invalid data (${problems.length} problem${problems.length === 1 ? '' : 's'}):\n` +
        problems.map((p) => `  - ${p}`).join('\n'),
    );
    this.name = 'DataError';
  }
}

const CHAMP_RE = /^championships\/(\d+)\/championship\.yaml$/;
const TOUR_RE = /^championships\/(\d+)\/leagues\/([^/]+)\/tour-(\d{2})\.csv$/;

export function buildDataset(files: RawFiles): Dataset {
  const problems: string[] = [];
  const at = (file: string, msg: string) => problems.push(`data/${file}: ${msg}`);

  function readYaml<S extends z.ZodType>(file: string, schema: S): z.output<S> | null {
    const text = files[file];
    if (text === undefined) {
      at(file, 'file is missing');
      return null;
    }
    let raw: unknown;
    try {
      raw = parseYaml(text);
    } catch (e) {
      at(file, `YAML syntax error: ${(e as Error).message}`);
      return null;
    }
    const res = schema.safeParse(raw);
    if (!res.success) {
      formatIssues(res.error).forEach((m) => at(file, m));
      return null;
    }
    return res.data;
  }

  function readCsv(file: string, required: string[]) {
    try {
      const table = parseCsv(files[file]);
      const missing = required.filter((c) => !table.header.includes(c));
      if (missing.length) {
        at(file, `missing column(s): ${missing.join(', ')}`);
        return null;
      }
      return table;
    } catch (e) {
      at(file, (e as Error).message);
      return null;
    }
  }

  // ---- config.yaml ----
  const config = readYaml('config.yaml', configSchema);
  const leagueInfo = new Map<string, { id: string; name: string; order: number; time: string | null }>();
  if (config) {
    for (const l of config.leagues) {
      if (leagueInfo.has(l.id)) at('config.yaml', `league id "${l.id}" is listed twice`);
      leagueInfo.set(l.id, { id: l.id, name: l.name, order: l.order, time: l.time ?? null });
    }
  }

  // ---- teams.csv ----
  const teams = new Map<string, Team>();
  const nameOwner = new Map<string, string>();
  if (files['teams.csv'] === undefined) at('teams.csv', 'file is missing');
  else {
    const table = readCsv('teams.csv', ['id', 'name', 'captain', 'aliases']);
    for (const row of table?.rows ?? []) {
      const res = teamRowSchema.safeParse(row.values);
      if (!res.success) {
        formatIssues(res.error).forEach((m) => at('teams.csv', `line ${row.line}: ${m}`));
        continue;
      }
      const r = res.data;
      if (teams.has(r.id)) {
        at('teams.csv', `line ${row.line}: duplicate team id "${r.id}"`);
        continue;
      }
      const team: Team = {
        id: r.id,
        name: r.name,
        captain: r.captain || null,
        aliases: r.aliases
          .split('|')
          .map((a) => a.trim())
          .filter(Boolean),
      };
      for (const n of [team.name, ...team.aliases]) {
        const key = normalizeName(n);
        const owner = nameOwner.get(key);
        if (owner && owner !== team.id) {
          at('teams.csv', `line ${row.line}: name/alias "${n}" is already used by "${owner}"`);
        }
        nameOwner.set(key, team.id);
      }
      teams.set(team.id, team);
    }
  }

  // ---- championships ----
  const championships = new Map<number, Championship>();
  const champFiles = Object.keys(files).filter((f) => CHAMP_RE.test(f));
  for (const file of champFiles) {
    const folderNum = Number(CHAMP_RE.exec(file)![1]);
    const champ = readYaml(file, championshipSchema);
    if (!champ) continue;
    if (champ.number !== folderNum) {
      at(file, `number is ${champ.number} but the folder is ${folderNum}`);
      continue;
    }
    const leagues: League[] = [];
    for (const leagueId of champ.leagues) {
      const info = leagueInfo.get(leagueId);
      if (!info) {
        at(file, `league "${leagueId}" is not defined in config.yaml`);
        continue;
      }
      const league = readLeague(folderNum, leagueId, info, champ.venue);
      if (league) leagues.push(league);
    }
    leagues.sort((a, b) => a.order - b.order);
    championships.set(folderNum, { number: folderNum, season: champ.season, venue: champ.venue, leagues });
  }

  // Tour files in folders that no championship/league declares are mistakes too.
  for (const file of Object.keys(files)) {
    if (!file.startsWith('championships/')) continue;
    if (CHAMP_RE.test(file) || /\/league\.yaml$/.test(file)) continue;
    const m = TOUR_RE.exec(file);
    if (!m) {
      at(file, 'unexpected file (tour files must be named tour-01.csv … tour-NN.csv)');
      continue;
    }
    const champ = championships.get(Number(m[1]));
    if (champ && !champ.leagues.some((l) => l.id === m[2])) {
      at(file, `league "${m[2]}" is not listed in championship ${m[1]}`);
    }
  }

  if (config && !championships.has(config.current) && !problems.length) {
    at('config.yaml', `current championship ${config.current} has no championships/${config.current}/championship.yaml`);
  }

  if (problems.length) throw new DataError(problems);

  return {
    current: config!.current,
    leagues: [...leagueInfo.values()].sort((a, b) => a.order - b.order),
    teams,
    championships,
  };

  // ---- helpers that need the closure ----

  function readLeague(
    champNum: number,
    leagueId: string,
    info: { id: string; name: string; order: number; time: string | null },
    defaultVenue: string,
  ): League | null {
    const dir = `championships/${champNum}/leagues/${leagueId}`;
    const lf = readYaml(`${dir}/league.yaml`, leagueFileSchema);
    if (!lf) return null;

    const ns = lf.tours.map((t) => t.n);
    ns.forEach((n, i) => {
      if (n !== i + 1) at(`${dir}/league.yaml`, `tours must be numbered 1, 2, 3 … in order (found ${n} at position ${i + 1})`);
    });

    const tours: Tour[] = lf.tours.map((t) => ({
      n: t.n,
      date: t.date ?? null,
      time: t.time ?? info.time,
      venue: t.venue ?? defaultVenue,
      hosts: t.hosts,
      authors: t.authors,
      results: null,
    }));

    for (const file of Object.keys(files)) {
      const m = TOUR_RE.exec(file);
      if (!m || Number(m[1]) !== champNum || m[2] !== leagueId) continue;
      const n = Number(m[3]);
      const tour = tours.find((t) => t.n === n);
      if (!tour) {
        at(file, `tour ${n} is not listed in ${dir}/league.yaml`);
        continue;
      }
      const results = readTour(file);
      if (results && results.length > 0 && !tour.date) {
        at(file, `tour ${n} has results but no date in league.yaml`);
      }
      tour.results = results;
    }

    return { id: leagueId, name: info.name, order: info.order, promote: lf.promote, relegate: lf.relegate, tours };
  }

  function readTour(file: string): TourResultRow[] | null {
    const table = readCsv(file, ['team_id', 'half1', 'half2', 'total']);
    if (!table) return null;
    const seen = new Set<string>();
    const out: TourResultRow[] = [];
    for (const row of table.rows) {
      const where = `line ${row.line}`;
      const res = tourRowSchema.safeParse(row.values);
      if (!res.success) {
        formatIssues(res.error).forEach((m) => at(file, `${where}: ${m}`));
        continue;
      }
      const r = res.data;
      if (!teams.has(r.team_id)) at(file, `${where}: unknown team id "${r.team_id}" (add it to teams.csv first)`);
      if (seen.has(r.team_id)) at(file, `${where}: team "${r.team_id}" appears twice in this tour`);
      seen.add(r.team_id);
      if ((r.half1 === null) !== (r.half2 === null)) {
        at(file, `${where}: give both halves or leave both empty`);
      } else if (r.half1 !== null && r.half2 !== null && r.half1 + r.half2 !== r.total) {
        at(file, `${where}: half1 + half2 = ${r.half1 + r.half2} but total is ${r.total}`);
      }
      out.push({ teamId: r.team_id, half1: r.half1, half2: r.half2, total: r.total, guest: r.guest });
    }
    return out;
  }
}
