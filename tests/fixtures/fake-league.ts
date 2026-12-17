/**
 * Fake teams and tours for standings tests. Never copy into data/.
 */
import type { StandingsTourInput } from '../../src/lib/standings';

const r = (teamId: string, total: number, guest = false) => ({ teamId, total, guest });

/**
 * Tour 1: owls, foxes, bears, wolves play (min 10).
 * Tour 2: owls, foxes, bears play; wolves miss it; lynx joins late (min 8).
 * Tour 3: date set, no results yet.
 */
export const fakeTours: StandingsTourInput[] = [
  { n: 1, results: [r('t-owls', 20), r('t-foxes', 15), r('t-bears', 12), r('t-wolves', 10)] },
  { n: 2, results: [r('t-owls', 18), r('t-foxes', 17), r('t-bears', 15), r('t-lynx', 8), r('t-guests', 3, true)] },
  { n: 3, results: null },
];
