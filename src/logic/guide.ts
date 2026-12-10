// What the guide says in the shop (story.json). Pure: no Phaser.

import { RUN, STORY } from '../data/index.ts';
import type { RunState } from './run.ts';

export interface GuideLine {
  text: string;
  stage: number; // which guide frames to show (0, 1, 2)
}

/** The line for the shop before wave `next`, on layer `layer`. */
export function guideLine(run: RunState, next: number, layer: number, rand: () => number): GuideLine {
  const done = next - 1;
  // just landed after a guardian: he talks his way out of what it said
  const after = (STORY.afterGuardian as Record<string, { guideStage: number; text: string }>)[String(done)];
  if (after) return { text: after.text, stage: after.guideStage };
  // a guardian is next: he lies about it
  if (next % RUN.guardianEvery === 0) {
    const before = (STORY.beforeGuardian as Record<string, string>)[String(next)];
    if (before) return { text: before, stage: layer };
  }
  const all = (STORY.waveLines as Record<string, string[]>)[String(layer)] ?? [];
  let free = all.filter((l) => !run.usedLines.includes(l));
  if (free.length === 0) free = all;
  const text = free[Math.floor(rand() * free.length) % free.length] ?? '...';
  run.usedLines.push(text);
  return { text, stage: layer };
}

export function deathLine(rand: () => number): string {
  const lines = STORY.death;
  return lines[Math.floor(rand() * lines.length) % lines.length];
}
