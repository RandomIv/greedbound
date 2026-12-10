import type Phaser from 'phaser';

// Sound effects and the background loop. Sounds are made in sfx/ and loaded in BootScene.
// sfx() skips a sound if the same one played a moment ago, so 6 guns and 100 coins
// do not turn into noise.

/** volume of each effect (default 0.5) */
const VOLUME: Record<string, number> = {
  'shot-bullet': 0.22, 'shot-pellet': 0.3, 'shot-round': 0.3,
  hit: 0.18, crit: 0.3, kill: 0.3, 'kill-elite': 0.5,
  coin: 0.15, spawn: 0.1, spit: 0.3, charge: 0.45,
  explode: 0.7, spike: 0.25, 'spike-click': 0.25, lava: 0.35,
  slam: 0.7, roar: 0.7, summon: 0.5, 'guardian-die': 0.8,
  hurt: 0.55, die: 0.7, 'wave-start': 0.45, 'wave-end': 0.45, fall: 0.7, win: 0.7,
  'shrine-appear': 0.4, 'shrine-take': 0.55, 'aegis-block': 0.5, 'chest-open': 0.55,
  'ui-click': 0.35, 'ui-hover': 0.15, buy: 0.45, sell: 0.4, reroll: 0.4, lock: 0.4, deny: 0.4, sign: 0.55, page: 0.2, pause: 0.4,
};

/** ms before the same effect can play again (default 30) */
const GAP: Record<string, number> = {
  'shot-bullet': 70, 'shot-pellet': 90, 'shot-round': 90,
  hit: 45, crit: 60, kill: 40, coin: 35, spawn: 150, spike: 120, 'spike-click': 120, lava: 300, explode: 80,
};

const MUSIC_VOLUME = 0.45;
const FADE_MS = 900;

const lastPlayed: Record<string, number> = {};
let music: Phaser.Sound.BaseSound | null = null;
let musicKey = '';

export function sfx(scene: Phaser.Scene, key: string, volume = 1): void {
  if (!scene.cache.audio.exists(key)) return;
  const now = performance.now();
  if (now - (lastPlayed[key] ?? 0) < (GAP[key] ?? 30)) return;
  lastPlayed[key] = now;
  // a little random pitch so repeats do not sound the same
  scene.sound.play(key, { volume: (VOLUME[key] ?? 0.5) * volume, detune: (Math.random() - 0.5) * 120 });
}

/** switch the background loop; the old one fades out, the new one fades in */
export function playMusic(scene: Phaser.Scene, key: string): void {
  if (key === musicKey || !scene.cache.audio.exists(key)) return;
  const old = music;
  if (old) fade(old, 0, () => old.destroy());
  musicKey = key;
  music = scene.sound.add(key, { loop: true, volume: 0 });
  music.play();
  fade(music, MUSIC_VOLUME);
}

export function stopMusic(): void {
  if (music) {
    const old = music;
    fade(old, 0, () => old.destroy());
  }
  music = null;
  musicKey = '';
}

/** fade with a plain timer, so it keeps going when the scene that started it stops */
function fade(s: Phaser.Sound.BaseSound, to: number, done?: () => void): void {
  const snd = s as unknown as { volume: number };
  const from = snd.volume;
  const start = performance.now();
  const id = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / FADE_MS);
    snd.volume = from + (to - from) * k;
    if (k >= 1) {
      clearInterval(id);
      done?.();
    }
  }, 30);
}
