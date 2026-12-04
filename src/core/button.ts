import type Phaser from 'phaser';
import { label } from './ui.ts';
import { sfx } from './audio.ts';

const COLORS = { fill: 0x1a1022, hover: 0x2a1a36, line: 0x45304f, lineHover: 0xffb347, off: 0x120a18 };

export interface Button {
  bg: Phaser.GameObjects.Rectangle;
  text: Phaser.GameObjects.Text;
  setLabel(s: string): void;
  setEnabled(on: boolean): void;
  destroy(): void;
}

/** A simple clickable box with a label, used on every menu screen. */
export function button(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  text: string,
  onClick: () => void,
  size = 22,
): Button {
  const bg = scene.add.rectangle(x, y, w, h, COLORS.fill, 0.95).setStrokeStyle(3, COLORS.line);
  const t = label(scene, x, y, text, size);
  let enabled = true;
  bg.setInteractive({ useHandCursor: true });
  bg.on('pointerover', () => {
    if (!enabled) return;
    bg.setFillStyle(COLORS.hover, 0.95).setStrokeStyle(3, COLORS.lineHover);
    sfx(scene, 'ui-hover');
  });
  bg.on('pointerout', () => bg.setFillStyle(enabled ? COLORS.fill : COLORS.off, 0.95).setStrokeStyle(3, COLORS.line));
  bg.on('pointerdown', () => {
    if (!enabled) return;
    sfx(scene, 'ui-click');
    onClick();
  });
  return {
    bg,
    text: t,
    setLabel: (s) => t.setText(s),
    setEnabled: (on) => {
      enabled = on;
      bg.setFillStyle(on ? COLORS.fill : COLORS.off, 0.95);
      t.setAlpha(on ? 1 : 0.45);
    },
    destroy: () => {
      bg.destroy();
      t.destroy();
    },
  };
}
