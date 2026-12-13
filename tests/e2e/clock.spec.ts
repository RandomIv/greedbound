import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type Phaser from 'phaser';

// Time spent on the pause screen or in the shop must not count against the wave timer.
// (Bug: the wave clock ran on Phaser's loop time, which keeps going while the game scene
// is paused, so a wave started after 15 s in the shop lost 15 s at once.)

type GameWindow = Window & { game?: Phaser.Game };
type GS = {
  now: number;
  waves: { phase: string; wave: number; endsAt: number };
  startNextWave(n: number): void;
};

const WAIT = 20_000;
const IDLE_MS = 5000; // time spent on a paused screen

async function waveMsLeft(page: Page): Promise<number> {
  return page.evaluate(() => {
    const gs = (window as GameWindow).game!.scene.getScene('game') as unknown as GS;
    return gs.waves.endsAt - gs.now;
  });
}

async function startRun(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForFunction(() => (window as GameWindow).game?.scene.isActive('menu') ?? false, undefined, { timeout: WAIT });
  await page.keyboard.press('Enter'); // hero select
  await page.waitForFunction(() => (window as GameWindow).game!.scene.isActive('select'), undefined, { timeout: WAIT });
  await page.keyboard.press('Enter'); // the Mercenary
  await page.waitForFunction(() => (window as GameWindow).game!.scene.isActive('story'), undefined, { timeout: WAIT });
  await page.keyboard.press('Escape'); // skip the intro
  await page.waitForFunction(
    () => {
      const gs = (window as GameWindow).game?.scene.getScene('game') as unknown as GS | undefined;
      return gs?.waves?.phase === 'fight';
    },
    undefined,
    { timeout: WAIT },
  );
}

test('the pause screen stops the wave timer', async ({ page }) => {
  await startRun(page);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => (window as GameWindow).game!.scene.isActive('pause'), undefined, { timeout: WAIT });
  const before = await waveMsLeft(page);
  await page.waitForTimeout(IDLE_MS);
  await page.keyboard.press('Escape'); // resume
  await page.waitForTimeout(500);
  const after = await waveMsLeft(page);
  expect(before - after).toBeLessThan(1500);
});

test('time in the shop does not eat the next wave', async ({ page }) => {
  await startRun(page);
  await page.keyboard.press('n'); // dev shortcut: end wave 1 now
  await page.waitForFunction(() => (window as GameWindow).game!.scene.isActive('shop'), undefined, { timeout: WAIT });
  await page.waitForTimeout(IDLE_MS);
  // leave the shop the way its button does when there is no contract offer
  await page.evaluate(() => {
    const g = (window as GameWindow).game!;
    g.scene.stop('shop');
    (g.scene.getScene('game') as unknown as GS).startNextWave(2);
  });
  await page.waitForTimeout(500);
  const left = await waveMsLeft(page);
  const full = await page.evaluate(() => {
    const gs = (window as GameWindow).game!.scene.getScene('game') as unknown as GS;
    return gs.waves.wave;
  });
  expect(full).toBe(2);
  // wave 2 is 20+ s long; after 0.5 s of play almost all of it must be left
  expect(left).toBeGreaterThan(18_000);
});
