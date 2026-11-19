// How each guardian picks its next attack. Pure: the systems in src/systems/guardians/ carry the attacks out.
// `count` is how many attacks the guardian has started, including this one.

/** Sentinel: every third attack calls up crawlers; otherwise a slam when the hero is close, rocks when far. */
export type SentinelMove = 'summon' | 'slam' | 'rocks';
const SLAM_RANGE = 100;

export function sentinelMove(count: number, distance: number): SentinelMove {
  if (count % 3 === 0) return 'summon';
  return distance < SLAM_RANGE ? 'slam' : 'rocks';
}

/** Warden: bats every fourth attack, a rune ring every other one (or when the hero is far), else a shield bash. */
export type WardenMove = 'summon' | 'runes' | 'bash';
const BASH_RANGE = 170;

export function wardenMove(count: number, distance: number): WardenMove {
  const turn = count % 4;
  if (turn === 0) return 'summon';
  if (turn === 2 || distance > BASH_RANGE) return 'runes';
  return 'bash';
}

/** Pit Maw: phase 1 above 66% HP, phase 2 above 33%, phase 3 below. */
export type MawStage = 1 | 2 | 3;
export type MawMove = 'ring' | 'bite' | 'rain' | 'summon';

const MAW_PLAN: Record<MawStage, MawMove[]> = {
  1: ['ring', 'bite', 'ring', 'bite'],
  2: ['ring', 'rain', 'bite', 'rain'],
  3: ['summon', 'rain', 'bite', 'ring'],
};

export function mawStage(hpFraction: number): MawStage {
  return hpFraction > 0.66 ? 1 : hpFraction > 0.33 ? 2 : 3;
}

export function mawMove(stage: MawStage, count: number): MawMove {
  return MAW_PLAN[stage][count % 4];
}
