// Boss music: a driving loop with drums, a pulsing bass, a dark pad and a stab melody.
// Notes are put on an exact beat grid and whatever rings past the end is wrapped back
// to the start, so the loop has no seam and no gap in the rhythm.
import { RATE, lowpass, mix, noise, normalize, note, reseed, silence, tone } from './lib.ts';
import type { Sound } from './lib.ts';

interface Track {
  bpm: number;
  bars: number;
  chords: string[][]; // one chord per 2 bars: [bass root, pad notes...]
  riff: number[]; // bass pattern in 16ths: semitones above the root, -1 = rest
  melody: Array<[number, string]>; // [16th step inside 2 bars, note]
  heavy: boolean;
}

const kick = (heavy: boolean) =>
  mix(tone({ dur: 0.3, freq: heavy ? 110 : 130, to: 40, vol: 1, decay: 12 }), noise({ dur: 0.02, hp: 2000, vol: 0.3, decay: 80 }));
const snare = () => mix(noise({ dur: 0.18, hp: 1200, lp: 7000, vol: 0.55, decay: 20 }), tone({ dur: 0.1, freq: 210, to: 160, type: 'tri', vol: 0.35, decay: 25 }));
const hat = (open: boolean) => noise({ dur: open ? 0.12 : 0.03, hp: 6500, vol: 0.18, decay: open ? 25 : 90 });
const bass = (f: number, len: number) => lowpass(tone({ dur: len, freq: f, type: 'saw', vol: 0.55, decay: 6 }), 700);
const stab = (f: number) => lowpass(mix(tone({ dur: 0.35, freq: f, type: 'square', vol: 0.18, decay: 9 }), tone({ dur: 0.35, freq: f * 1.005, type: 'saw', vol: 0.18, decay: 9 })), 2500);

/** a slow swelling pad of detuned saws with a tremolo */
function pad(freqs: number[], dur: number, tremolo: number): Sound {
  const out = silence(dur);
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x = 0;
    for (const f of freqs) for (const d of [0.996, 1.004]) x += 2 * ((t * f * d) % 1) - 1;
    const swell = Math.min(1, t / (dur * 0.4)) * Math.min(1, (dur - t) / 0.05);
    out[i] = (x / (freqs.length * 2)) * 0.22 * swell * (0.75 + 0.25 * Math.sin(t * Math.PI * 2 * tremolo));
  }
  return lowpass(out, 1100);
}

function render(tr: Track): Sound {
  const beat = 60 / tr.bpm;
  const six = beat / 4;
  const loopLen = Math.round(tr.bars * 4 * beat * RATE);
  const parts: Array<[number, Sound]> = [];
  const steps = tr.bars * 16;

  for (let s = 0; s < steps; s++) {
    const t = s * six;
    const inBar = s % 16;
    const section = Math.floor(s / 32); // which chord
    const [root, ...padNotes] = tr.chords[section % tr.chords.length];
    const rootF = note(root);

    // drums: kick on 1 and 3 with a pickup, snare on 2 and 4, hats on 8ths
    if (inBar === 0 || inBar === 8 || inBar === 14 || (tr.heavy && inBar === 6)) parts.push([t, kick(tr.heavy)]);
    if (inBar === 4 || inBar === 12) parts.push([t, snare()]);
    if (tr.heavy && s % 32 === 30) parts.push([t, snare()], [t + six, snare()]);
    if (s % 2 === 0) parts.push([t, hat(inBar === 14)]);

    // bass riff
    const r = tr.riff[s % tr.riff.length];
    if (r >= 0) parts.push([t, bass(rootF * 2 ** (r / 12), six * 0.95)]);

    // pad: one long chord every 2 bars
    if (s % 32 === 0) parts.push([t, pad(padNotes.map(note), 32 * six, tr.heavy ? 6 : 4)]);

    // the stab melody
    for (const [at, n] of tr.melody) if (s % 32 === at) parts.push([t, stab(note(n))]);
  }

  // wrap anything ringing past the end back to the start
  const long = mix([0, silence(tr.bars * 4 * beat + 2)], ...parts);
  const out = long.slice(0, loopLen);
  for (let i = loopLen; i < long.length; i++) out[i - loopLen] += long[i];
  return normalize(out, 0.62);
}

export const MUSIC: Record<string, () => Sound> = {
  // Sentinel and Warden: E minor, tense, with the tritone in the riff
  'music-boss': () => {
    reseed(505);
    return render({
      bpm: 138,
      bars: 8,
      chords: [
        ['E2', 'E3', 'G3', 'B3'],
        ['C2', 'C3', 'E3', 'G3'],
        ['A1', 'A2', 'C3', 'E3'],
        ['B1', 'B2', 'D#3', 'F#3'],
      ],
      riff: [0, -1, 0, 12, 0, -1, 0, 3, 0, -1, 0, 12, 6, -1, 5, 3],
      melody: [[0, 'E5'], [3, 'G5'], [6, 'A#5'], [8, 'B5'], [16, 'E5'], [19, 'G5'], [22, 'F#5'], [24, 'D#5']],
      heavy: false,
    });
  },
  // Pit Maw: faster, lower, heavier drums, a darker pad
  'music-final': () => {
    reseed(606);
    return render({
      bpm: 156,
      bars: 8,
      chords: [
        ['D2', 'D3', 'F3', 'A3'],
        ['A#1', 'A#2', 'D3', 'F3'],
        ['G1', 'G2', 'A#2', 'D3'],
        ['A1', 'A2', 'C#3', 'E3'],
      ],
      riff: [0, 0, 12, 0, 1, 0, 12, 0, 0, 0, 12, 0, 6, 5, 3, 1],
      melody: [[0, 'D5'], [2, 'D#5'], [4, 'A5'], [8, 'G#5'], [12, 'F5'], [16, 'D5'], [18, 'D#5'], [20, 'A5'], [24, 'C#6'], [28, 'A5']],
      heavy: true,
    });
  },
};
