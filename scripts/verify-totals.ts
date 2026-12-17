/**
 * Compare computed standings with a published standings table.
 *
 *   npm run verify                 # current championship, league II, latest published table
 *   npm run verify -- 71 II        # explicit championship and league
 *
 * Reads sources/<champ>/<league>/standings-after-tour-NN.csv (a transcription of
 * the published table: one column per tour, "*" before a value = italic fill-in)
 * and reports every difference. It never changes any data.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseCsv } from '../src/lib/csv';
import { loadData, findLeague } from '../src/lib/data';
import { computeStandings } from '../src/lib/standings';

const data = loadData();
const champNum = Number(process.argv[2] ?? data.current);
const leagueId = process.argv[3] ?? 'II';

const champ = data.championships.get(champNum);
const found = champ && findLeague(champ, leagueId);
if (!found) {
  console.error(`No league "${leagueId}" in championship ${champNum}.`);
  process.exit(1);
}
const league = found;

const dir = join(process.cwd(), 'sources', String(champNum), leagueId);
const published = existsSync(dir)
  ? readdirSync(dir).filter((f) => /^standings-after-tour-\d{2}\.csv$/.test(f)).sort().at(-1)
  : undefined;
if (!published) {
  console.error(`No sources/${champNum}/${leagueId}/standings-after-tour-NN.csv to compare with.`);
  process.exit(1);
}

const table = parseCsv(readFileSync(join(dir, published), 'utf8'));
const tourCols = table.header.filter((h) => /^t\d+$/.test(h));
const standings = computeStandings(league.tours, { promote: league.promote, relegate: league.relegate });
const computed = new Map(standings.rows.map((r) => [r.teamId, r]));
const name = (id: string) => data.teams.get(id)?.name ?? id;

const lines: string[] = [];
const seen = new Set<string>();

for (const row of table.rows) {
  const id = row.values.team_id;
  seen.add(id);
  const pubTotal = Number(row.values.published_total);
  const c = computed.get(id);
  if (!c) {
    lines.push(`MISSING  ${name(id)} (${id}): in the published table, but has no results in our data`);
    continue;
  }
  const cellDiffs: string[] = [];
  tourCols.forEach((col, i) => {
    const raw = row.values[col];
    if (raw === '') return;
    const pubItalic = raw.startsWith('*');
    const pubValue = Number(raw.replace('*', ''));
    const cell = c.cells[i];
    if (!cell) {
      cellDiffs.push(`tour ${i + 1}: published ${raw}, we have no counted tour`);
    } else if (cell.value !== pubValue || cell.substituted !== pubItalic) {
      const ours = (cell.substituted ? '*' : '') + cell.value;
      cellDiffs.push(`tour ${i + 1}: published ${raw}, computed ${ours}`);
    }
  });
  if (c.total !== pubTotal || cellDiffs.length) {
    const head =
      c.total !== pubTotal
        ? `TOTAL    ${name(id)} (${id}): published ${pubTotal}, computed ${c.total}`
        : `CELL     ${name(id)} (${id}): totals match (${pubTotal})`;
    lines.push(head, ...cellDiffs.map((d) => `           ${d}`));
  }
}
for (const id of computed.keys()) {
  if (!seen.has(id)) lines.push(`EXTRA    ${name(id)} (${id}): computed, but not in the published table`);
}

console.log(`Compared ${champNum} / ${league.name} with sources/${champNum}/${leagueId}/${published}`);
console.log(`Teams: published ${table.rows.length}, computed ${standings.rows.length}. Counted tours: ${standings.countedTours.join(', ')}`);
console.log(lines.length ? lines.join('\n') : 'No differences.');
