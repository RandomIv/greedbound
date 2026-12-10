// Stat modifiers. Pure: no Phaser.
//
// Items, shrine buffs and contracts all change hero stats the same way: a modifier
// says which stat, add or multiply, how much, and who added it (source). Timed ones
// (shrines) also have `until` in game ms and drop off in tickModifiers().
//
// stat = (base + all adds) * all muls

import type { StatName } from '../types.ts';

export interface Modifier {
  stat: StatName;
  op: 'add' | 'mul';
  value: number;
  source: string; // 'item:bandage:2', 'shrine:aegis', 'contract'...
  until?: number; // game time in ms, only for timed modifiers
}

let mods: Modifier[] = [];

export function addModifier(m: Modifier): void {
  mods.push(m);
}

/** remove every modifier that came from this source */
export function removeSource(source: string): void {
  mods = mods.filter((m) => m.source !== source);
}

/** remove every modifier whose source starts with prefix ('shrine:', 'contract') */
export function removeSourcePrefix(prefix: string): void {
  mods = mods.filter((m) => !m.source.startsWith(prefix));
}

export function hasSource(source: string): boolean {
  return mods.some((m) => m.source === source);
}

export function clearModifiers(): void {
  mods = [];
}

/** drop timed modifiers that ran out, returns their sources (so the shrine icons can go away) */
export function tickModifiers(now: number): string[] {
  const ended: string[] = [];
  mods = mods.filter((m) => {
    if (m.until !== undefined && now >= m.until) {
      if (!ended.includes(m.source)) ended.push(m.source);
      return false;
    }
    return true;
  });
  return ended;
}

/** puts the same timer on all modifiers from one source (picking up the same shrine again resets it) */
export function resetTimer(source: string, until: number): void {
  for (const m of mods) if (m.source === source) m.until = until;
}

export function applyModifiers(base: number, stat: StatName): number {
  let add = 0;
  let mul = 1;
  for (const m of mods) {
    if (m.stat !== stat) continue;
    if (m.op === 'add') add += m.value;
    else mul *= m.value;
  }
  return (base + add) * mul;
}

/** for the shop build panel and tests */
export function allModifiers(): readonly Modifier[] {
  return mods;
}
