/**
 * In-memory data files with FAKE teams, used only by tests.
 * Never copy any of this into data/.
 */
import type { RawFiles } from '../../src/lib/validate';

export function fakeFiles(overrides: RawFiles = {}): RawFiles {
  return {
    'config.yaml': [
      'current: 1',
      'leagues:',
      '  - { id: A, name: "ლიგა A", order: 1, time: "13:00" }',
      '  - { id: B, name: "ლიგა B", order: 2 }',
    ].join('\n'),
    'teams.csv': [
      'id,name,captain,aliases',
      't-alpha,Alpha,Cap One,Alfa|Old Alpha',
      't-beta,"Beta, the team",Cap Two,',
      't-gamma,Gamma,,',
    ].join('\n'),
    'championships/1/championship.yaml': 'number: 1\nseason: "ტესტი"\nvenue: "Test Hall"\nleagues: [A, B]\n',
    'championships/1/leagues/A/league.yaml': [
      'promote: 1',
      'relegate: 1',
      'tours:',
      '  - { n: 1, date: "2030-01-06", hosts: [Host], authors: [Author] }',
      '  - { n: 2, date: "2030-01-13", time: "15:00", venue: "Other Hall" }',
      '  - { n: 3 }',
    ].join('\n'),
    'championships/1/leagues/A/tour-01.csv': [
      'team_id,half1,half2,total',
      't-alpha,10,9,19',
      't-beta,,,15',
    ].join('\n'),
    'championships/1/leagues/B/league.yaml': 'promote: 0\nrelegate: 0\ntours: []\n',
    ...overrides,
  };
}
