import type Phaser from 'phaser';

// What the HUD shows. GameScene's systems write these values into the game registry;
// HudScene only reads them. Use these helpers instead of raw registry keys, so a typo
// is a type error.

export interface HudData {
  heroName: string;
  hp: number;
  maxHp: number;
  coins: number;
  kills: number;
  wave: number;
  waveMax: number;
  layerName: string;
  timeLeft: number; // seconds left in a regular wave, 0 on guardian waves
  guardianName: string; // '' when no guardian is up
  guardianHp: number;
  guardianMax: number;
  message: string; // the latest big announcement
  messageId: number; // goes up by one with every announcement
  dead: boolean;
  won: boolean;
}

type Registry = Phaser.Data.DataManager;

/** Start a run: everything back to zero. */
export function resetHud(reg: Registry, start: Pick<HudData, 'heroName' | 'hp' | 'maxHp' | 'waveMax'>): void {
  const data: HudData = {
    coins: 0, kills: 0, wave: 0, layerName: '', timeLeft: 0,
    guardianName: '', guardianHp: 0, guardianMax: 0,
    message: '', messageId: 0, dead: false, won: false,
    ...start,
  };
  reg.set(data);
}

export function getHud<K extends keyof HudData>(reg: Registry, key: K): HudData[K] {
  return reg.get(key) as HudData[K];
}

export function setHud(reg: Registry, values: Partial<HudData>): void {
  reg.set(values);
}

export function addHud(reg: Registry, key: 'coins' | 'kills', amount: number): void {
  reg.inc(key, amount);
}

/** Show a big message in the middle of the screen. A message with '\n' stays up longer. */
export function announce(reg: Registry, text: string): void {
  reg.set('message', text);
  reg.inc('messageId', 1);
}
