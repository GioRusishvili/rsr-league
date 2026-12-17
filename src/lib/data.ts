/**
 * Build-time data access. Reads every file under data/, validates it once
 * (buildDataset throws a DataError that fails the build), and caches it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { buildDataset, type RawFiles } from './validate';
import type { Championship, Dataset, League } from './types';

const DATA_DIR = join(process.cwd(), 'data');

function readTree(dir: string, root = dir, out: RawFiles = {}): RawFiles {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) readTree(full, root, out);
    else out[relative(root, full).split(sep).join('/')] = readFileSync(full, 'utf8');
  }
  return out;
}

let cached: Dataset | null = null;

export function loadData(dataDir = DATA_DIR): Dataset {
  if (dataDir !== DATA_DIR) return buildDataset(readTree(dataDir));
  cached ??= buildDataset(readTree(dataDir));
  return cached;
}

export function currentChampionship(data = loadData()): Championship {
  return data.championships.get(data.current)!;
}

export function findLeague(champ: Championship, leagueId: string): League | undefined {
  return champ.leagues.find((l) => l.id === leagueId);
}
