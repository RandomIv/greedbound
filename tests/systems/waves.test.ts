import { beforeEach, describe, expect, it, vi } from 'vitest';

// Waves only needs Phaser for the event bus and sounds; swap those for fakes so the real
// wave system runs in Node against a fake game scene and a fake clock.
vi.mock('../../src/core/events.ts', () => ({ bus: { emit: vi.fn(), on: vi.fn(() => () => {}) } }));
vi.mock('../../src/core/audio.ts', () => ({ sfx: vi.fn(), playMusic: vi.fn(), stopMusic: vi.fn() }));

import { Waves } from '../../src/systems/Waves.ts';
import { bus } from '../../src/core/events.ts';
import { RUN } from '../../src/data/index.ts';
import { enemiesInWave, isGuardianWave, spawnInterval, waveLength } from '../../src/logic/scaling.ts';
import { resetWaveMods, signContract, waveMods } from '../../src/logic/contracts.ts';
import { clearModifiers } from '../../src/logic/modifiers.ts';
import { newRun } from '../../src/logic/run.ts';
import type { ContractKey } from '../../src/types.ts';
import { fakeGame } from './fake-game.ts';

const STEP = 1; // ms per simulated frame: small, so frame timing cannot hide or cause anything
const QUIET_MS = RUN.quietEndSeconds * 1000;
const REGULAR_WAVES = Array.from({ length: RUN.waves }, (_, i) => i + 1).filter((n) => !isGuardianWave(n));

beforeEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  clearModifiers();
  resetWaveMods();
});

/** Play regular wave n from start to end on the fake clock; returns what happened. */
function playWave(n: number, contract?: ContractKey) {
  const f = fakeGame();
  if (contract) signContract(newRun('mercenary', 'pistol'), contract, 0);
  const waves = new Waves(f.scene);
  waves.startWave(n);
  const lengthMs = (waveLength(n) + waveMods.seconds) * 1000;
  let t = 0;
  while (waves.phase === 'fight' && t < lengthMs + 1000) {
    t += STEP;
    f.advance(t);
    waves.update(t);
  }
  return { ...f, waves, lengthMs, endedAt: t };
}

describe('regular waves', () => {
  it('end on their timer (20 s on wave 1), then open the shop for the next wave', () => {
    const w = playWave(1);
    expect(w.waves.phase).toBe('pause');
    expect(w.endedAt).toBe(20_000);
    expect(vi.mocked(bus.emit)).toHaveBeenCalledWith('waveEnded', 1);
    w.advance(w.endedAt + 2200);
    expect(w.game.intermission).toHaveBeenCalledWith(2);
  });

  it('send the first enemy 0.6 s in, then one every spawn interval', () => {
    const w = playWave(1);
    expect(w.spawns[0].at).toBe(600);
    expect(w.spawns[1].at - w.spawns[0].at).toBe(spawnInterval(1));
  });

  it('when the timer ends, enemies vanish and the coins on the floor go to the hero before the contract ends', () => {
    const w = playWave(3, 'bloodlust');
    expect(w.game.enemies.clear).toHaveBeenCalled();
    expect(w.game.coins.collectAll).toHaveBeenCalled();
    expect(w.game.hazards.clear).toHaveBeenCalled();
    // coins first, so the contract's coin multiplier still counts for them
    const collected = w.game.coins.collectAll.mock.invocationCallOrder[0];
    const ended = vi.mocked(bus.emit).mock.calls.findIndex(([e]) => e === 'waveEnded');
    expect(collected).toBeLessThan(vi.mocked(bus.emit).mock.invocationCallOrder[ended]);
  });

  it('never have more than 150 enemies alive', () => {
    const f = fakeGame();
    f.game.enemies.count = RUN.maxEnemies;
    const waves = new Waves(f.scene);
    waves.startWave(14);
    for (let t = 0; t < 30_000; t += 10) {
      f.advance(t);
      waves.update(t);
    }
    expect(f.spawns).toEqual([]);
  });

  it('the last 2 s of every regular wave are quiet: no new spawns (GDD "Layers, waves and guardians")', () => {
    const late: string[] = [];
    for (const n of REGULAR_WAVES) {
      const w = playWave(n);
      const quietFrom = w.lengthMs - QUIET_MS;
      const inQuiet = w.spawns.filter((s) => s.at >= quietFrom).map((s) => (s.at / 1000).toFixed(1));
      if (inQuiet.length) late.push(`wave ${n} (${waveLength(n)} s): spawns at ${inQuiet.join(', ')} s`);
    }
    expect(late).toEqual([]);
  });

  it('send the GDD number of enemies per wave, 15 x 1.12^(n-1) (+-1)', () => {
    const off: string[] = [];
    for (const n of REGULAR_WAVES) {
      const sent = playWave(n).spawns.length;
      if (Math.abs(sent - enemiesInWave(n)) > 1) off.push(`wave ${n}: ${sent} spawned, GDD says ${enemiesInWave(n)}`);
    }
    expect(off).toEqual([]);
  });
});

describe('elites', () => {
  it('never appear before wave 6, even on the luckiest roll', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    for (const n of [1, 2, 3, 4]) expect(playWave(n).spawns.some((s) => s.elite)).toBe(false);
  });

  it('can appear from wave 6', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(playWave(6).spawns.every((s) => s.elite)).toBe(true);
  });
});

describe('contracts that change the wave', () => {
  it('Horde: 50% more enemies (spawns come 1.5 times as often)', () => {
    const w = playWave(2, 'horde');
    expect(w.spawns[1].at - w.spawns[0].at).toBeCloseTo(spawnInterval(2) / 1.5, 0);
  });

  it('Overtime: the wave lasts 15 s longer', () => {
    expect(playWave(4, 'overtime').endedAt).toBe((waveLength(4) + 15) * 1000);
  });

  it('Elite Hunt: two extra elites spawn', () => {
    const w = playWave(2, 'eliteHunt'); // wave 2 has no random elites, so every elite here is from the contract
    expect(w.spawns.filter((s) => s.elite)).toHaveLength(2);
  });
});

describe('guardian waves', () => {
  function startGuardianWave(n: number) {
    const f = fakeGame('sentinel');
    const waves = new Waves(f.scene);
    waves.startWave(n);
    return { ...f, waves };
  }

  it('have no timer and bring the layer guardian', () => {
    const g = startGuardianWave(5);
    expect(g.waves.phase).toBe('guardian');
    expect(g.registry.get('timeLeft')).toBe(0);
    expect(g.game.guardians.arrive).toHaveBeenCalledWith('sentinel');
    for (let t = 0; t <= 120_000; t += 100) {
      g.advance(t);
      g.waves.update(t);
    }
    expect(g.waves.phase).toBe('guardian'); // still going after 2 minutes: it ends only when the guardian dies
  });

  it('keep sending small enemies, but at most 7 at once', () => {
    const g = startGuardianWave(10);
    g.game.enemies.count = RUN.guardianWave.maxEnemies;
    for (let t = 0; t <= 30_000; t += 10) g.waves.update(t);
    expect(g.spawns).toEqual([]);
    g.game.enemies.count = 6;
    for (let t = 30_000; t <= 40_000; t += 10) {
      g.advance(t);
      g.waves.update(t);
    }
    expect(g.spawns.length).toBeGreaterThan(0);
    expect(g.spawns.every((s) => !s.elite)).toBe(true);
  });
});

describe('the N key in the dev build (skip)', () => {
  it('ends a regular wave right away and goes on to the shop', () => {
    const f = fakeGame();
    const waves = new Waves(f.scene);
    waves.startWave(3);
    f.advance(5000);
    waves.update(5000);
    waves.skip();
    waves.update(5001);
    expect(waves.phase).toBe('pause');
    expect(vi.mocked(bus.emit)).toHaveBeenCalledWith('waveEnded', 3);
    f.advance(5001 + 2200);
    expect(f.game.intermission).toHaveBeenCalledWith(4);
  });

  it('kills the guardian on a guardian wave', () => {
    const f = fakeGame();
    const waves = new Waves(f.scene);
    waves.startWave(5);
    waves.skip();
    expect(f.game.guardians.skip).toHaveBeenCalled();
  });

  it('does nothing once the hero is dead', () => {
    const f = fakeGame();
    const waves = new Waves(f.scene);
    waves.startWave(3);
    f.game.player.dead = true;
    waves.skip();
    waves.update(100);
    expect(waves.phase).toBe('fight');
  });
});
