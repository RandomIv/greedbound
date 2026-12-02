// Makes the sound effects and background loops from sfx/ into WAV files:
//   public/assets/audio/<key>.wav
//   src/generated/sounds.json   the list of keys, read by BootScene
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodeWav } from './wav.ts';
import { buildAll } from '../sfx/index.ts';
import { RATE } from '../sfx/lib.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const audioDir = join(root, 'public', 'assets', 'audio');
const generatedDir = join(root, 'src', 'generated');
for (const dir of [audioDir, generatedDir]) mkdirSync(dir, { recursive: true });

const sounds = buildAll();
let bytes = 0;
for (const [key, s] of Object.entries(sounds)) {
  const wav = encodeWav(s, RATE);
  bytes += wav.length;
  writeFileSync(join(audioDir, `${key}.wav`), wav);
}
writeFileSync(join(generatedDir, 'sounds.json'), JSON.stringify(Object.keys(sounds), null, 2) + '\n');
console.log(`${Object.keys(sounds).length} sounds, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
