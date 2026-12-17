import { describe, expect, it } from 'vitest';
import {
  computeStandings,
  formatPlace,
  rankTour,
  tieBreakFromOrder,
  type StandingsTourInput,
} from '../src/lib/standings';
import { fakeTours } from './fixtures/fake-league';

const byId = (s: ReturnType<typeof computeStandings>) => Object.fromEntries(s.rows.map((r) => [r.teamId, r]));

describe('computeStandings', () => {
  const s = computeStandings(fakeTours);
  const rows = byId(s);

  it('sums the counted tours', () => {
    expect(rows['t-owls'].total).toBe(38);
    expect(rows['t-foxes'].total).toBe(32);
    expect(s.rows.map((r) => r.teamId)).toEqual(['t-owls', 't-foxes', 't-bears', 't-lynx', 't-wolves']);
  });

  it('only counts tours that have results', () => {
    expect(s.countedTours).toEqual([1, 2]);
    expect(rows['t-owls'].cells[2]).toBeNull();
    expect(computeStandings([{ n: 1, results: [] }, { n: 2, results: null }]).rows).toEqual([]);
  });

  it('gives a missed tour the lowest total of that tour, marked as substituted', () => {
    expect(s.tourMinimum.get(2)).toBe(8);
    expect(rows['t-wolves'].cells[1]).toEqual({ value: 8, substituted: true });
    expect(rows['t-wolves'].total).toBe(18);
    expect(rows['t-owls'].cells[1]).toEqual({ value: 18, substituted: false });
  });

  it('fills earlier tours for a team that joined late', () => {
    expect(rows['t-lynx'].cells[0]).toEqual({ value: 10, substituted: true });
    expect(rows['t-lynx'].total).toBe(18);
  });

  it('keeps guests out of the table and out of the minimum', () => {
    expect(rows['t-guests']).toBeUndefined();
    expect(s.tourMinimum.get(2)).not.toBe(3);
  });

  it('a tour with only guest rows does not count', () => {
    const t: StandingsTourInput[] = [{ n: 1, results: [{ teamId: 't-x', total: 5, guest: true }] }];
    expect(computeStandings(t).countedTours).toEqual([]);
  });

  it('shares places between equal totals', () => {
    // lynx and wolves both have 18
    expect(rows['t-lynx'].place).toEqual({ from: 4, to: 5 });
    expect(rows['t-wolves'].place).toEqual({ from: 4, to: 5 });
    expect(rows['t-bears'].place).toEqual({ from: 3, to: 3 });
    expect(formatPlace(rows['t-lynx'].place)).toBe('4–5');
    expect(formatPlace(rows['t-bears'].place)).toBe('3');
  });

  it('uses displayOrder only for on-screen order of tied teams', () => {
    const rev = computeStandings(fakeTours, { displayOrder: (a, b) => (a < b ? 1 : -1) });
    expect(rev.rows.slice(3).map((r) => r.teamId)).toEqual(['t-wolves', 't-lynx']);
    expect(rev.rows[3].place).toEqual({ from: 4, to: 5 });
  });

  it('can apply an official order as a tie-break later', () => {
    const t = computeStandings(fakeTours, { tieBreak: tieBreakFromOrder(['t-wolves', 't-lynx']) });
    expect(byId(t)['t-wolves'].place).toEqual({ from: 4, to: 4 });
    expect(byId(t)['t-lynx'].place).toEqual({ from: 5, to: 5 });
  });
});

describe('zones', () => {
  it('draws no line for 0', () => {
    const s = computeStandings(fakeTours, { promote: 0, relegate: 0 });
    expect(s.promoteLineAfter).toBeNull();
    expect(s.relegateLineAfter).toBeNull();
    expect(s.rows.every((r) => r.zone === null)).toBe(true);
  });

  it('marks promotion and relegation rows', () => {
    const s = computeStandings(fakeTours, { promote: 2, relegate: 2 });
    expect(s.promoteLineAfter).toBe(2);
    expect(s.relegateLineAfter).toBe(3);
    expect(s.rows.map((r) => r.zone)).toEqual(['promote', 'promote', null, 'relegate', 'relegate']);
    expect(s.rows.some((r) => r.zoneUndecided)).toBe(false);
  });

  it('flags a shared place that straddles a zone line', () => {
    const s = computeStandings(fakeTours, { promote: 4 });
    const r = byId(s);
    expect(computeStandings(fakeTours, { relegate: 1 }).rows.filter((x) => x.zoneUndecided)).toHaveLength(2);
    expect(r['t-lynx'].zoneUndecided).toBe(true);
    expect(r['t-wolves'].zoneUndecided).toBe(true);
    expect(r['t-bears'].zoneUndecided).toBe(false);
  });

  it('clamps zones larger than the table', () => {
    const s = computeStandings(fakeTours, { promote: 99 });
    expect(s.promoteLineAfter).toBe(5);
  });
});

describe('rankTour', () => {
  it('ranks a single tour with shared places, guests included', () => {
    const ranked = rankTour(fakeTours[1].results!);
    expect(ranked.map((x) => [x.row.teamId, formatPlace(x.place)])).toEqual([
      ['t-owls', '1'],
      ['t-foxes', '2'],
      ['t-bears', '3'],
      ['t-lynx', '4'],
      ['t-guests', '5'],
    ]);
    const tied = rankTour([{ total: 5 }, { total: 7 }, { total: 5 }]);
    expect(tied.map((x) => formatPlace(x.place))).toEqual(['1', '2–3', '2–3']);
  });
});
