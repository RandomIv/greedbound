// Names and data shapes shared by data, logic and systems.

export type HeroKey = 'mercenary' | 'brawler' | 'sharpshooter';
export type WeaponKey = 'pistol' | 'shotgun' | 'rifle';

export type RegularKind = 'crawler' | 'bat' | 'spitter' | 'brute' | 'splitter';
export type GuardianKind = 'sentinel' | 'warden' | 'maw';
export type EnemyKind = RegularKind | GuardianKind;

export type HazardKind = 'barrels' | 'spikes' | 'lava';

export type StatName =
  | 'maxHp' // hit points
  | 'regen' // HP per second
  | 'armor' // flat damage reduction per hit (a hit always does at least 1)
  | 'speed' // move speed, px per second
  | 'damage' // damage multiplier (1 = 100%)
  | 'attackSpeed' // fire rate multiplier (1 = 100%)
  | 'crit' // crit chance 0..1 (a crit does double damage)
  | 'range' // weapon range multiplier
  | 'pickup' // coin pickup radius, px
  | 'projectiles' // extra bullets per shot
  | 'pierce' // extra enemies each bullet passes through
  | 'burn' // chance 0..1 to set an enemy on fire
  | 'luck' // pushes shop rarities up
  | 'greed' // chance 0..1 that a coin counts twice
  | 'healOnKill' // chance 0..1 to heal 1 HP on a kill
  | 'damageTaken'; // multiplier for damage the hero takes (1 = normal)

export type Stats = Record<StatName, number>;

/** src/data/weapons.json. Distances are in arena pixels (GDD px x 0.475). */
export interface WeaponDef {
  name: string;
  damage: number; // per bullet
  cooldown: number; // ms between shots
  range: number; // px
  speed: number; // bullet speed, px per second
  pierce: number; // enemies one bullet hits
  pellets: number; // bullets per shot
  spread: number; // total spread angle in radians
  knockback: number; // px per hit
  sprite: string;
  anim: string;
  rotate: boolean; // turn the bullet sprite to its direction
}

/** src/data/heroes.json. `stats` there lists only what differs from `base`. */
export interface HeroDef {
  key: HeroKey;
  name: string;
  sheet: string;
  weapon: WeaponKey;
  muzzle: [number, number]; // gun tip relative to the feet, facing right
  bonus: string;
  drawback: string;
  stats: Stats;
}

/** src/data/enemies.json. HP and damage are base values; regular enemies scale with the wave. */
export interface EnemyDef {
  hp: number;
  damage: number; // contact damage
  speed: number;
  sheet: string;
  anim: string;
  frame: number; // frame size in pixels
  feet: number; // pixel row of the feet inside the frame
  body: [number, number, number, number]; // hit box: w, h, offsetX, offsetY in frame pixels
  aimY: number; // how far above the feet shots aim
  coins: number;
  shadow: [number, number, number] | null; // scaleX, scaleY, alpha; null = no shadow
  firstWave?: number; // regular enemies: first wave it can spawn on
  weight?: number; // regular enemies: spawn weight
  guardianName?: string; // guardians only: the name on the health bar
  aboveFloor?: boolean; // not hurt by spikes or lava (it flies, or sits in the pit)
}

/** src/data/layers.json: one entry per layer of the Pit, top to bottom. */
export interface LayerDef {
  name: string;
  floor: string; // floor tile sheet
  floorWeights: [number, number, number]; // cumulative chances of floor tiles 0, 1 and 2
  deco: string; // decoration sheet
  decoFrames: number;
  flatDeco: number[]; // decoration frames that lie flat (drawn under everything)
  carving: number; // frame of the wall carving
  guardian: GuardianKind;
  hazard: HazardKind;
  seal: boolean; // the seal is drawn in the middle of this layer
}

export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

/** src/data/items.json: one shop offer. Weapons use `weapon`, items use `mods`. */
export interface ItemDef {
  key: string;
  kind: 'weapon' | 'item';
  weapon?: WeaponKey;
  name: string;
  rarity: Rarity;
  price: number;
  desc: string;
  mods?: Array<{ stat: StatName; op: 'add' | 'mul'; value: number }>;
}

export type ContractKey =
  | 'bloodlust' | 'darkness' | 'ironWill' | 'horde' | 'glassCannon'
  | 'overtime' | 'volatile' | 'eliteHunt' | 'silence' | 'tax';

/** src/data/contracts.json */
export interface ContractDef {
  key: ContractKey;
  name: string;
  penalty: string;
  reward: string;
  values: Record<string, number>;
}

export type ShrineKind = 'magnet' | 'aegis' | 'piercing';
