// One shared palette for every sprite. Each character in a sprite grid maps to a color here.
// '.' is transparent. Colors may have an alpha byte (#rrggbbaa).
// Ramps are hue-shifted: shadows lean purple, highlights lean yellow.

export const PALETTE: Record<string, string> = {
  // shared
  '0': '#140c1c', // outline
  '1': '#241628', // deep shadow
  w: '#f4ecdc', // white (eyes, teeth, glints)

  // hero cloak (brown)
  a: '#2e1a24',
  b: '#4f2a2c',
  c: '#7a4334',
  d: '#a8653f',
  e: '#d0925a',
  h: '#1a0f1c', // hood interior

  // skin
  s: '#7e4239',
  t: '#c27a5c',
  u: '#e8b08a',

  // leather
  l: '#3a2424',
  L: '#66392c',
  k: '#8d553a',

  // pants (dark cloth)
  '3': '#2b2a3e',
  '4': '#45445e',
  '5': '#62617e',

  // metal
  m: '#393f52',
  n: '#6b7891',
  o: '#aebbd0',
  O: '#f0f4fa',

  // scarf (red)
  r: '#6e1a2c',
  R: '#a83240',
  S: '#e0584e',
  T: '#ff9a6e',

  // gold
  '6': '#b8862e',
  '7': '#f2cd5c',
  '@': '#fff3b0',
  $: '#6e4a16',

  // crawler (green)
  f: '#10261e',
  g: '#1c4a2e',
  i: '#2e7a38',
  j: '#56ad3f',
  J: '#98d850',
  K: '#d6f283',

  // flesh / mouths
  x: '#5c1430',
  X: '#9a2a48',
  y: '#d0506a',

  // red eyes
  E: '#ff3b3b',
  F: '#ffd08a',

  // bat body (purple)
  v: '#1e1236',
  V: '#352057',
  P: '#4f3082',
  Q: '#7a52b8',
  U: '#a98ae0',

  // bat wing membrane
  M: '#3a1838',
  N: '#62284f',
  Y: '#8f3f66',
  Z: '#c0627e',
  z: '#ffe14a', // yellow eyes

  // spitter (yellow-orange)
  '8': '#3a1e12',
  '9': '#6e3a14',
  A: '#b06a1a',
  B: '#e0a42a',
  C: '#f7d84a',
  D: '#fff59a',

  // acid (green glow)
  G: '#1f6a3a',
  H: '#3fbf4a',
  I: '#a6ff5e',

  // stone floor
  ':': '#17111d',
  ';': '#1f1827',
  '-': '#291f32',
  '=': '#33283d',
  '+': '#43364e',
  '*': '#594863',

  // fire / glow
  '~': '#ff6a2a',
  '^': '#ffb347',
  '&': '#ff9d3a',

  // dirt layer (dark to light)
  '[': '#1c120e',
  ']': '#2b1c15',
  '{': '#3b281c',
  '}': '#4f3624',
  '<': '#674a31',
  '>': '#86653f',

  // cave stone, cold and wet (dark to light)
  '?': '#10141d',
  '%': '#18202b',
  _: '#212c38',
  '`': '#2d3b48',
  ',': '#41556a',
  // moss and water
  'ψ': '#5d7488', // wet stone highlight
  W: '#24402a',
  '2': '#38663a',
  q: '#17344f',
  p: '#2e6488',

  // ancient runes (the seal, guardians, shrines)
  '(': '#123a46',
  ')': '#2a9fb0',
  '!': '#a8fff4',

  // bone
  'ζ': '#4e4038',
  'η': '#93806c',
  'θ': '#d6c8ac',

  // brute hide (ox-blood)
  'α': '#240c14',
  'β': '#461a24',
  'γ': '#702c30',
  'δ': '#a0463c',
  'ε': '#cc6e50',

  // clay (dirt guardian)
  'κ': '#3a2018',
  'λ': '#5e3624',
  'μ': '#8a5534',
  'ν': '#b87b4a',
  'ξ': '#dcae78',

  // obsidian / worm hide
  'ο': '#0e0a12',
  'π': '#1e1626',
  'ρ': '#322538',
  'σ': '#4c3a50',
  'τ': '#6e5870',

  // brawler tunic (deep blue)
  'Γ': '#181a36',
  'Δ': '#262f5c',
  'Λ': '#3c4f8c',
  'Σ': '#6680bc',

  // sharpshooter coat (dark olive)
  'Ξ': '#161c18',
  'Π': '#263128',
  'Φ': '#3d4d3a',
  'Ω': '#5f7454',
  'ω': '#8ea074',
  // sharpshooter scarf (mustard)
  'χ': '#6e4c18',
  'φ': '#b4802a',
  'υ': '#e8bc52',

  // the guide: robe and glowing eyes
  'ι': '#1a1222',
  'ς': '#2c1f36',
  'ϑ': '#45304f',
  'ϖ': '#664a6a',
  'Ϙ': '#7cff9c', // eye glow, stage 1
  'ϙ': '#d8ff6a', // eye glow, stage 2
  'Ϛ': '#ff5a3a', // eye glow, stage 3

  // shadow (semi-transparent)
  '#': '#0a050e88',
};
