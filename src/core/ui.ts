import type Phaser from 'phaser';

export const FONT = '"Courier New", ui-monospace, monospace';

export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size = 20,
  color = '#f4ecdc',
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
      stroke: '#140c1c',
      strokeThickness: Math.max(3, Math.round(size / 5)),
    })
    .setOrigin(0.5);
}

/** Cover an area with random floor tiles, each tile drawn `scale` times bigger.
 * `weights` are the cumulative chances of tiles 0, 1 and 2 (the rest is tile 3). */
export function floor(
  scene: Phaser.Scene,
  w: number,
  h: number,
  scale: number,
  depth = 0,
  key = 'floor-volcano',
  weights: [number, number, number] = [0.6, 0.88, 0.985],
): Phaser.GameObjects.Image[] {
  const size = 16 * scale;
  const tiles: Phaser.GameObjects.Image[] = [];
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      const r = Math.random();
      const frame = r < weights[0] ? 0 : r < weights[1] ? 1 : r < weights[2] ? 2 : 3;
      tiles.push(scene.add.image(x, y, key, frame).setOrigin(0).setScale(scale).setDepth(depth));
    }
  }
  return tiles;
}
