import { describe, expect, it } from 'vitest';
import { buildDataset, DataError } from '../src/lib/validate';
import { fakeFiles } from './fixtures/files';

const TOUR = 'championships/1/leagues/A/tour-01.csv';

function problemsOf(overrides: Record<string, string>): string[] {
  try {
    buildDataset(fakeFiles(overrides));
  } catch (e) {
    if (e instanceof DataError) return e.problems;
    throw e;
  }
  return [];
}

function tour(...rows: string[]) {
  return { [TOUR]: ['team_id,half1,half2,total', ...rows].join('\n') };
}

describe('buildDataset', () => {
  it('loads valid data', () => {
    const d = buildDataset(fakeFiles());
    expect(d.current).toBe(1);
    expect(d.teams.get('t-beta')?.name).toBe('Beta, the team');
    expect(d.teams.get('t-alpha')?.aliases).toEqual(['Alfa', 'Old Alpha']);
    expect(d.teams.get('t-gamma')?.captain).toBeNull();
    const a = d.championships.get(1)!.leagues[0];
    expect(a.tours[0]).toMatchObject({ time: '13:00', venue: 'Test Hall', hosts: ['Host'] });
    expect(a.tours[1]).toMatchObject({ time: '15:00', venue: 'Other Hall', results: null });
    expect(a.tours[2].date).toBeNull();
    expect(a.tours[0].results).toEqual([
      { teamId: 't-alpha', half1: 10, half2: 9, total: 19, guest: false },
      { teamId: 't-beta', half1: null, half2: null, total: 15, guest: false },
    ]);
  });

  it('reads the optional guest column', () => {
    const d = buildDataset(
      fakeFiles({ [TOUR]: 'team_id,half1,half2,total,guest\nt-alpha,1,2,3,\nt-beta,1,1,2,1\n' }),
    );
    expect(d.championships.get(1)!.leagues[0].tours[0].results!.map((r) => r.guest)).toEqual([false, true]);
  });

  it('rejects an unknown team id', () => {
    expect(problemsOf(tour('t-nobody,1,1,2'))).toEqual([
      expect.stringContaining('unknown team id "t-nobody"'),
    ]);
  });

  it('rejects a half above 12', () => {
    expect(problemsOf(tour('t-alpha,13,1,14'))[0]).toMatch(/line 2: half1: a half is scored 0–12/);
  });

  it('rejects half1 + half2 != total', () => {
    expect(problemsOf(tour('t-alpha,5,5,11'))[0]).toMatch(/half1 \+ half2 = 10 but total is 11/);
  });

  it('rejects only one half given', () => {
    expect(problemsOf(tour('t-alpha,5,,5'))[0]).toMatch(/both halves/);
  });

  it('rejects a duplicate team in a tour', () => {
    expect(problemsOf(tour('t-alpha,1,1,2', 't-alpha,2,2,4'))[0]).toMatch(/appears twice/);
  });

  it('rejects a tour not listed in league.yaml and results for a tour without a date', () => {
    const p = problemsOf({
      'championships/1/leagues/A/tour-04.csv': 'team_id,half1,half2,total\nt-alpha,1,1,2\n',
      'championships/1/leagues/A/tour-03.csv': 'team_id,half1,half2,total\nt-alpha,1,1,2\n',
    });
    expect(p).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/tour-04\.csv: tour 4 is not listed/),
        expect.stringMatching(/tour-03\.csv: tour 3 has results but no date/),
      ]),
    );
  });

  it('rejects badly named files', () => {
    expect(problemsOf({ 'championships/1/leagues/A/tour-5.csv': 'x' })[0]).toMatch(/unexpected file/);
  });

  it('rejects duplicate team ids and clashing aliases', () => {
    const p = problemsOf({
      'teams.csv': 'id,name,captain,aliases\nt-a,A,,\nt-a,B,,\nt-c,C,,a\n',
    });
    expect(p.slice(0, 2)).toEqual([
      expect.stringMatching(/duplicate team id "t-a"/),
      expect.stringMatching(/alias "a" is already used by "t-a"/),
    ]);
  });

  it('rejects a bad team id format and bad YAML values', () => {
    const p = problemsOf({
      'teams.csv': 'id,name,captain,aliases\nAlpha Team,A,,\n',
      'championships/1/leagues/B/league.yaml': 'promote: -1\nrelegate: 0\ntours: [{ n: 1, date: "13.12.2026" }]\n',
    });
    expect(p).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/teams\.csv: line 2: id: team id must look like/),
        expect.stringMatching(/B\/league\.yaml: promote/),
        expect.stringMatching(/tours\.0\.date: date must look like/),
      ]),
    );
  });

  it('rejects a league missing from config', () => {
    const p = problemsOf({
      'championships/1/championship.yaml': 'number: 1\nseason: x\nvenue: y\nleagues: [A, Z]\n',
    });
    expect(p[0]).toMatch(/league "Z" is not defined in config\.yaml/);
  });

  it('reports every problem at once', () => {
    expect(problemsOf(tour('t-nobody,1,1,2', 't-alpha,13,0,13', 't-beta,5,5,11'))).toHaveLength(3);
  });
});
