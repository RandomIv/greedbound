// Every sound in the game, by key. tools/build-sounds.ts writes them to public/assets/audio/.
import { AMBIENT } from './ambient.ts';
import { EFFECTS } from './effects.ts';
import { MUSIC } from './music.ts';
import { normalize, reseed } from './lib.ts';
import type { Sound } from './lib.ts';

export function buildAll(): Record<string, Sound> {
  const out: Record<string, Sound> = {};
  for (const [key, make] of Object.entries(EFFECTS)) {
    reseed(key.length * 977 + key.charCodeAt(0));
    out[key] = normalize(make(), 0.85);
  }
  for (const [key, make] of Object.entries(AMBIENT)) out[key] = make();
  for (const [key, make] of Object.entries(MUSIC)) out[key] = make();
  return out;
}
