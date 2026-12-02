// A tiny synth for making the game's sounds in code (like art/ for the sprites).
// Everything works on Float32Array sample buffers at RATE.

export const RATE = 22050;
export type Wave = 'sine' | 'square' | 'saw' | 'tri' | 'noise';
export type Sound = Float32Array;

/** seeded random, so the sounds come out the same every build */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

let rand = rng(12345);
export function reseed(seed: number): void {
  rand = rng(seed);
}
export function random(): number {
  return rand();
}

export function silence(sec: number): Sound {
  return new Float32Array(Math.max(1, Math.round(sec * RATE)));
}

function osc(type: Wave, phase: number): number {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'sine':
      return Math.sin(p * Math.PI * 2);
    case 'square':
      return p < 0.5 ? 1 : -1;
    case 'saw':
      return 2 * p - 1;
    case 'tri':
      return 1 - 4 * Math.abs(p - 0.5);
    default:
      return rand() * 2 - 1;
  }
}

export interface ToneOpts {
  dur: number;
  freq: number;
  to?: number; // slide to this frequency (exponential)
  type?: Wave;
  vol?: number;
  attack?: number; // seconds
  decay?: number; // exp decay speed, 0 = hold until the end
  vibrato?: [number, number]; // speed Hz, depth (0..1 of the frequency)
}

/** one oscillator with a pitch slide and an envelope */
export function tone(o: ToneOpts): Sound {
  const out = silence(o.dur);
  const type = o.type ?? 'sine';
  const vol = o.vol ?? 0.5;
  const attack = o.attack ?? 0.004;
  const to = o.to ?? o.freq;
  let phase = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    const k = t / o.dur;
    let f = o.freq * Math.pow(to / o.freq, k);
    if (o.vibrato) f *= 1 + Math.sin(t * Math.PI * 2 * o.vibrato[0]) * o.vibrato[1];
    phase += f / RATE;
    out[i] = osc(type, phase) * vol * env(t, o.dur, attack, o.decay ?? 0);
  }
  return out;
}

export interface NoiseOpts {
  dur: number;
  vol?: number;
  attack?: number;
  decay?: number;
  lp?: number; // low pass cutoff, Hz
  lpTo?: number; // the cutoff slides to this
  hp?: number; // high pass cutoff
  brown?: boolean; // deep rumbly noise instead of hiss
}

export function noise(o: NoiseOpts): Sound {
  const out = silence(o.dur);
  const vol = o.vol ?? 0.5;
  let brown = 0;
  let low = 0;
  let hpLow = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    let x = rand() * 2 - 1;
    if (o.brown) {
      brown = (brown + x * 0.08) * 0.995;
      x = brown * 3;
    }
    if (o.lp) {
      const fc = o.lpTo ? o.lp * Math.pow(o.lpTo / o.lp, t / o.dur) : o.lp;
      low += onePole(fc) * (x - low);
      x = low;
    }
    if (o.hp) {
      hpLow += onePole(o.hp) * (x - hpLow);
      x = x - hpLow;
    }
    out[i] = x * vol * env(t, o.dur, o.attack ?? 0.002, o.decay ?? 0);
  }
  return out;
}

function onePole(fc: number): number {
  return 1 - Math.exp((-2 * Math.PI * fc) / RATE);
}

/** attack, exponential decay, and a short fade at the end so nothing clicks */
function env(t: number, dur: number, attack: number, decay: number): number {
  let a = t < attack ? t / attack : 1;
  if (decay > 0) a *= Math.exp(-(t - attack > 0 ? t - attack : 0) * decay);
  const tail = dur - t;
  if (tail < 0.006) a *= Math.max(0, tail / 0.006);
  return a;
}

/** add sounds together; each part is [start second, sound] */
export function mix(...parts: Array<Sound | [number, Sound]>): Sound {
  const list = parts.map((p) => (Array.isArray(p) ? p : ([0, p] as [number, Sound])));
  const len = Math.max(...list.map(([at, s]) => Math.round(at * RATE) + s.length));
  const out = new Float32Array(len);
  for (const [at, s] of list) {
    const o = Math.round(at * RATE);
    for (let i = 0; i < s.length; i++) out[o + i] += s[i];
  }
  return out;
}

export function lowpass(s: Sound, fc: number): Sound {
  const a = onePole(fc);
  const out = new Float32Array(s.length);
  let y = 0;
  for (let i = 0; i < s.length; i++) {
    y += a * (s[i] - y);
    out[i] = y;
  }
  return out;
}

/** feedback echo; makes the sound longer by the tail */
export function echo(s: Sound, delay: number, feedback: number, wet = 0.5, tail = 1): Sound {
  const d = Math.round(delay * RATE);
  const out = new Float32Array(s.length + Math.round(tail * RATE));
  const buf = new Float32Array(out.length);
  for (let i = 0; i < out.length; i++) {
    const dry = i < s.length ? s[i] : 0;
    const back = i >= d ? buf[i - d] : 0;
    buf[i] = dry + back * feedback;
    out[i] = dry + back * wet;
  }
  return out;
}

/** fewer bits: the crunchy retro sound */
export function crush(s: Sound, bits: number): Sound {
  const steps = 2 ** (bits - 1);
  return s.map((x) => Math.round(x * steps) / steps);
}

export function gain(s: Sound, v: number): Sound {
  return s.map((x) => x * v);
}

export function normalize(s: Sound, peak: number): Sound {
  let max = 0;
  for (const x of s) max = Math.max(max, Math.abs(x));
  return max > 0 ? gain(s, peak / max) : s;
}

/** notes one after another, `step` seconds apart */
export function arp(freqs: number[], step: number, make: (f: number) => Sound): Sound {
  return mix(...freqs.map((f, i): [number, Sound] => [i * step, make(f)]));
}

/** make a buffer loop without a click: the last `fade` seconds are faded into the start */
export function loopify(s: Sound, fade: number): Sound {
  const f = Math.round(fade * RATE);
  const out = s.slice(0, s.length - f);
  for (let i = 0; i < f; i++) {
    const k = i / f;
    out[i] = out[i] * k + s[s.length - f + i] * (1 - k);
  }
  return out;
}

/** note name to Hz: 'A3', 'C#4' */
export function note(n: string): number {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const m = n.match(/^([A-G]#?)(\d)$/)!;
  const semis = names.indexOf(m[1]) + (Number(m[2]) + 1) * 12;
  return 440 * 2 ** ((semis - 69) / 12);
}
