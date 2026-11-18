// Wave and enemy scaling formulas from the GDD ("Enemy scaling", "Waves and bosses").
// Pure functions: no Phaser, no randomness.

import { RUN } from '../data/index.ts';

/** Waves 5, 10 and 15 are guardian fights. */
export function isGuardianWave(n: number): boolean {
  return n % RUN.guardianEvery === 0;
}

/** Regular wave length in seconds: 20 s on wave 1, +3 s per wave, capped at 60 s. */
export function waveLength(n: number): number {
  return Math.min(60, 20 + 3 * (n - 1));
}

/** Enemy HP multiplier: HP(n) = HP_base * (1 + 0.25 * (n - 1)). */
export function hpScale(n: number): number {
  return 1 + 0.25 * (n - 1);
}

/** Enemy damage multiplier: Damage(n) = Damage_base * (1 + 0.12 * (n - 1)). */
export function damageScale(n: number): number {
  return 1 + 0.12 * (n - 1);
}

/** Enemies per wave: 15 * 1.12^(n - 1), rounded. */
export function enemiesInWave(n: number): number {
  return Math.round(15 * 1.12 ** (n - 1));
}

/** Ms between spawns: the wave's enemies spread over the wave, leaving the last seconds quiet. */
export function spawnInterval(n: number): number {
  return ((waveLength(n) - RUN.quietEndSeconds) * 1000) / enemiesInWave(n);
}

/** HP of a regular enemy on wave n (elites have triple HP). */
export function enemyHp(baseHp: number, n: number, elite: boolean): number {
  return Math.round(baseHp * hpScale(n) * (elite ? RUN.elite.hpMultiplier : 1));
}

/** Damage of a regular enemy (contact or projectile) on wave n. */
export function enemyDamage(baseDamage: number, n: number): number {
  return Math.round(baseDamage * damageScale(n));
}

/** Chance that a spawn is an elite: from wave 6, 5% rising by 1% per wave. */
export function eliteChance(n: number): number {
  return n < 6 ? 0 : 0.05 + 0.01 * (n - 6);
}

/** Barrels placed at the start of a dirt wave (3 to 6). */
export function barrelCount(n: number): number {
  return Math.min(6, 3 + Math.floor((n - 1) / 2));
}

/** Spike traps that are armed on a cave wave (waves 6-10). */
export function spikeTrapCount(n: number): number {
  return Math.min(8, 3 + Math.max(0, n - 6));
}

/** Lava pools that can burn at once on a volcano wave (waves 11-15). */
export function lavaPoolCount(n: number): number {
  return Math.min(4, 1 + Math.max(0, n - 11));
}
