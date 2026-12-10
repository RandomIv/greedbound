// Saving to localStorage: the run (at the start of every shop), records and settings.
// localStorage can throw (private mode, blocked storage), so everything is in try/catch.

import type { HeroKey } from '../types.ts';
import type { RunState } from './run.ts';

const KEYS = { run: 'greedbound-run', records: 'greedbound-records', settings: 'greedbound-settings' };

export interface RunSave {
  run: RunState;
  nextWave: number; // the shop opens before this wave
  layer: number;
  money: number;
  kills: number;
  hp: number;
}

export interface Records {
  bestWave: number;
  runs: number;
  kills: number;
  wins: Record<HeroKey, number>;
}

export interface Settings {
  mute: boolean;
}

function read<T>(key: string): T | null {
  try {
    const s = localStorage.getItem(key);
    return s ? (JSON.parse(s) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // no storage, the game still works, it just does not remember
  }
}

export function saveRun(s: RunSave): void {
  write(KEYS.run, s);
}

export function loadRun(): RunSave | null {
  const s = read<RunSave>(KEYS.run);
  if (!s || !s.run || !s.run.hero) return null;
  return s;
}

export function clearRun(): void {
  write(KEYS.run, null);
}

export function loadRecords(): Records {
  const r = read<Records>(KEYS.records);
  return {
    bestWave: r?.bestWave ?? 0,
    runs: r?.runs ?? 0,
    kills: r?.kills ?? 0,
    wins: { mercenary: 0, brawler: 0, sharpshooter: 0, ...r?.wins },
  };
}

/** a run ended: returns the records and whether the wave is a new best */
export function addRunToRecords(hero: HeroKey, wave: number, kills: number, won: boolean): { records: Records; newBest: boolean } {
  const r = loadRecords();
  const newBest = wave > r.bestWave;
  r.bestWave = Math.max(r.bestWave, wave);
  r.runs += 1;
  r.kills += kills;
  if (won) r.wins[hero] += 1;
  write(KEYS.records, r);
  return { records: r, newBest };
}

export function loadSettings(): Settings {
  return { mute: false, ...read<Settings>(KEYS.settings) };
}

export function saveSettings(s: Settings): void {
  write(KEYS.settings, s);
}
