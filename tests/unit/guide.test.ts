import { beforeEach, describe, expect, it } from 'vitest';
import { deathLine, guideLine } from '../../src/logic/guide.ts';
import { newRun } from '../../src/logic/run.ts';
import type { RunState } from '../../src/logic/run.ts';
import { STORY } from '../../src/data/index.ts';
import { ALMOST_ONE, seeded } from '../helpers/rng.ts';

// guideLine(run, next, layer): the guide's line in the shop before wave `next`.

let run: RunState;
const waveLines = STORY.waveLines as Record<string, string[]>;

beforeEach(() => {
  run = newRun('mercenary', 'pistol');
});

describe("the guide's line in the shop", () => {
  it('before a guardian wave he lies about the guardian', () => {
    expect(guideLine(run, 5, 0, Math.random)).toEqual({ text: STORY.beforeGuardian['5'], stage: 0 });
    expect(guideLine(run, 10, 1, Math.random)).toEqual({ text: STORY.beforeGuardian['10'], stage: 1 });
    expect(guideLine(run, 15, 2, Math.random)).toEqual({ text: STORY.beforeGuardian['15'], stage: 2 });
  });

  it('right after a fall he talks his way out of what the guardian said, and looks more sinister', () => {
    expect(guideLine(run, 6, 1, Math.random)).toEqual({ text: STORY.afterGuardian['5'].text, stage: 1 });
    expect(guideLine(run, 11, 2, Math.random)).toEqual({ text: STORY.afterGuardian['10'].text, stage: 2 });
  });

  it('otherwise says a line from the current layer', () => {
    for (const [next, layer] of [[2, 0], [7, 1], [12, 2]]) {
      const line = guideLine(run, next, layer, seeded(next));
      expect(waveLines[String(layer)]).toContain(line.text);
      expect(line.stage).toBe(layer);
    }
  });

  it('does not repeat a line in the same run until all 10 of the layer were said', () => {
    const rand = seeded(31);
    const said = Array.from({ length: 10 }, () => guideLine(run, 3, 0, rand).text);
    expect(new Set(said).size).toBe(10);
    expect(waveLines['0']).toContain(guideLine(run, 3, 0, rand).text); // then starts over
  });

  it('works at the very end of the random range', () => {
    expect(waveLines['1']).toContain(guideLine(run, 8, 1, () => ALMOST_ONE).text);
  });
});

describe('the line on the results screen after death', () => {
  it('is one of the death lines', () => {
    for (const r of [0, 0.5, ALMOST_ONE]) expect(STORY.death).toContain(deathLine(() => r));
  });
});
