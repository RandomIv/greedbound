import type Phaser from 'phaser';
import { loadSettings, saveSettings } from '../logic/save.ts';

/** M key: mute or unmute everything, remembered between visits. */
export function toggleMute(scene: Phaser.Scene): void {
  const s = loadSettings();
  s.mute = !s.mute;
  saveSettings(s);
  scene.sound.mute = s.mute;
}

export function applySoundSettings(scene: Phaser.Scene): void {
  scene.sound.mute = loadSettings().mute;
}
