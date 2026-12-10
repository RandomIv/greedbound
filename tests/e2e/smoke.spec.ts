import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type Phaser from 'phaser';

// Browser smoke test on the dev build: menu -> hero select -> intro -> wave 1 -> pause ->
// quit to menu -> sprite gallery. Fails if a scene does not load, a sprite sheet or sound
// did not load, the canvas stays blank, or the page logs a console error, throws, or gets
// an error response. Saves a screenshot of every screen to docs/evidence/.
// (Console warnings are allowed: headless Chrome draws WebGL in software and warns about it.)

type GameWindow = Window & { game?: Phaser.Game };

const EVIDENCE = fileURLToPath(new URL('../../docs/evidence/', import.meta.url));
const SCENE_TIMEOUT = 20_000;
const readJson = <T>(path: string): T => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as T;
const SHEETS = Object.keys(readJson<Record<string, unknown>>('../../src/generated/sheets.json'));
const SOUNDS = readJson<string[]>('../../src/generated/sounds.json');

/** Wait until a Phaser scene is running; on failure, say which scenes were running instead. */
async function waitForScene(page: Page, key: string): Promise<void> {
  try {
    await page.waitForFunction((k) => (window as GameWindow).game?.scene.isActive(k) ?? false, key, { timeout: SCENE_TIMEOUT });
  } catch {
    const active = await page.evaluate(() => (window as GameWindow).game?.scene.getScenes(true).map((s) => s.scene.key) ?? []);
    throw new Error(`Scene "${key}" did not load within ${SCENE_TIMEOUT / 1000} s. Running: ${active.join(', ') || 'none'}`);
  }
}

/** How many different colours the game's last frame has (a blank or black canvas has 1 or 2). */
async function frameColors(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        (window as GameWindow).game!.renderer.snapshot((snap) => {
          if (!(snap instanceof HTMLImageElement)) return resolve(0);
          const c = document.createElement('canvas');
          c.width = snap.width;
          c.height = snap.height;
          const ctx = c.getContext('2d')!;
          ctx.drawImage(snap, 0, 0);
          const px = ctx.getImageData(0, 0, c.width, c.height).data;
          const seen = new Set<number>();
          for (let i = 0; i < px.length; i += 4 * 37) seen.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
          resolve(seen.size);
        });
      }),
  );
}

/** The screen is drawn: the canvas is on the page, full size, and not blank. Then a screenshot for the report. */
async function capture(page: Page, file: string): Promise<void> {
  const canvas = page.locator('#game canvas');
  await expect(canvas).toBeVisible();
  const box = (await canvas.boundingBox())!;
  expect(box.width).toBeGreaterThan(600);
  expect(box.height).toBeGreaterThan(300);
  expect(await frameColors(page), `${file}: the canvas looks blank`).toBeGreaterThan(20);
  await page.screenshot({ path: `${EVIDENCE}${file}` });
}

test('the game opens, a run starts, every screen loads, no errors', async ({ page }) => {
  mkdirSync(EVIDENCE, { recursive: true });
  const problems: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') problems.push(`console error: ${msg.text()}`);
  });
  page.on('pageerror', (err) => problems.push(`uncaught error: ${err.message}`));
  page.on('requestfailed', (req) => problems.push(`request failed: ${req.url()} (${req.failure()?.errorText})`));
  page.on('response', (res) => {
    if (res.status() >= 400) problems.push(`HTTP ${res.status()}: ${res.url()}`);
  });

  await test.step('main menu', async () => {
    await page.goto('/');
    await waitForScene(page, 'menu');
    // the dev server answers a missing file with index.html, so check what Phaser actually loaded
    const missing = await page.evaluate(
      ([sheets, sounds]) => {
        const g = (window as GameWindow).game!;
        return [
          ...sheets.filter((k) => !g.textures.exists(k)).map((k) => `sprite sheet ${k}`),
          ...sounds.filter((k) => !g.cache.audio.exists(k)).map((k) => `sound ${k}`),
        ];
      },
      [SHEETS, SOUNDS] as const,
    );
    expect(missing, 'assets that did not load').toEqual([]);
    await page.waitForTimeout(1200); // title and buttons settle
    await capture(page, '01-main-menu.png');
  });

  await test.step('hero select', async () => {
    await page.keyboard.press('Enter');
    await waitForScene(page, 'select');
    await page.waitForTimeout(600);
    await capture(page, '02-hero-select.png');
  });

  await test.step('intro story', async () => {
    await page.keyboard.press('Enter'); // start with the Mercenary
    await waitForScene(page, 'story');
    await page.waitForTimeout(2500); // the first page types out
    await capture(page, '03-intro-story.png');
  });

  await test.step('run starts: wave 1 with enemies on the floor', async () => {
    await page.keyboard.press('Escape'); // skip the intro
    await waitForScene(page, 'game');
    await waitForScene(page, 'hud');
    await page.waitForFunction(
      () => {
        const gs = (window as GameWindow).game?.scene.getScene('game') as unknown as { waves: { phase: string; wave: number }; enemies: { count: number } };
        return gs.waves.phase === 'fight' && gs.waves.wave === 1 && gs.enemies.count >= 3;
      },
      undefined,
      { timeout: SCENE_TIMEOUT },
    );
    await page.waitForTimeout(1500); // let the pistol fire a few shots
    await capture(page, '04-gameplay-wave-1.png');
  });

  await test.step('pause screen', async () => {
    await page.keyboard.press('Escape');
    await waitForScene(page, 'pause');
    expect(await page.evaluate(() => (window as GameWindow).game!.scene.isPaused('game'))).toBe(true);
    await page.waitForTimeout(400);
    await capture(page, '05-pause-menu.png');
  });

  await test.step('quit to menu, then the sprite gallery', async () => {
    await page.mouse.click(640, 470); // "Quit to menu"
    await waitForScene(page, 'menu');
    await page.keyboard.press('g');
    await waitForScene(page, 'gallery');
    await page.waitForTimeout(800);
    await capture(page, '06-sprite-gallery.png');
  });

  expect(problems, problems.join('\n')).toEqual([]);
});
