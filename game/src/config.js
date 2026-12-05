// OUTRUN THE SUPERNOVA — tuning, colours, and the whole Kestrel Reach.
// Every number the game uses lives here, so balancing is one file.
// Fiction: the survey vessel Wayfinder charts twelve worlds while their
// star dies. Twelve sols until the supernova. Slingshot is free fuel AND
// free time; the rover is the only way to bank a relic.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const FUEL_START = 100;
export const SOLS_START = 12;
export const CHAIN_MAX = 5;
export const RELIC_TOTAL = 6;
export const WORLD_TOTAL = 12;
export const SITE_TOTAL = 36;

export const BURN_FUEL_NEAR = 12;   // short hop between neighbouring worlds
export const BURN_FUEL_FAR = 35;    // long burn across the system
export const SURVEY_DATA_BASE = 120; // data for surveying one world, x chain
export const SITE_DATA = 60;         // data for revealing one hidden site
export const RELIC_DATA = 250;       // data for banking one relic
export const COMET_DATA = 150;       // data for intercepting the comet
export const CORE_SOL_BONUS = 2;     // scanning The Core buys back 2 sols, once
export const ROVER_BATTERY = 100;
export const ROVER_DRAIN_MOVE = 2.2; // battery per second while driving
export const ROVER_DRAIN_IDLE = 0.4; // battery per second standing still

export const STAR = { x: 700, y: 350, r: 46 };

// Supernova phases, by sols left. The star swells and reddens as the
// clock runs down; at 3 sols or less the whole frame pulses red.
export const STAR_PHASES = [
  { minSols: 10, name: 'YELLOW', core: '#ffd94d', glow: '#ffedb0', rim: '#ffb52e', scale: 1.00 },
  { minSols: 4,  name: 'ORANGE', core: '#ff9a2e', glow: '#ffc46b', rim: '#ff6a1f', scale: 1.25 },
  { minSols: 0,  name: 'RED',    core: '#ff3b1f', glow: '#ff7a52', rim: '#c21000', scale: 1.55 },
];

export const PALETTE = {
  space0: '#04060f',
  space1: '#0a1230',
  nebulaWarm: 'rgba(122, 62, 140, 0.20)',
  nebulaAmber: 'rgba(214, 124, 44, 0.14)',
  nebulaTeal: 'rgba(32, 120, 140, 0.16)',
  hudPanel: 'rgba(4, 10, 26, 0.82)',
  hudEdge: '#2e4a7a',
  hudText: '#dceaff',
  hudDim: '#8fa8cc',
  gold: '#ffc93d',
  goldDim: '#a8871f',
  green: '#59e39a',
  red: '#ff5148',
  amber: '#ff9a2e',
  cyan: '#54d8ff',
};

// The twelve worlds. x/y are chart positions, r is the drawn radius,
// ring is the gravity-ring radius the slingshot reads. Positions keep
// clear of the HUD: the log panel (x < 320, y 80–400), the controls
// (y > 640, x < 520) and the minimap (x > 1030, y > 530). Each world
// carries three hidden sites and a seeded palette so its texture is its own.
export const WORLDS = [
  { id: 'pyrrhos',  name: 'PYRRHOS',  x: 520, y: 210, r: 30, ring: 62,  kind: 'scorched', base: '#c65a1e', dark: '#6e2608', light: '#ffb347', accent: '#ff7a2e', moons: 0 },
  { id: 'kargath',  name: 'KARGATH',  x: 900, y: 200, r: 38, ring: 72,  kind: 'desert',   base: '#b4552a', dark: '#5e2410', light: '#e8a56b', accent: '#d97b3f', moons: 1, relic: 'The Hollow Bell' },
  { id: 'ondarion', name: 'ONDARION', x: 950, y: 460, r: 56, ring: 96,  kind: 'gas giant', base: '#c99a4b', dark: '#7a5a22', light: '#f2d492', accent: '#e8b64c', moons: 2, hasRing: true },
  { id: 'oceara',   name: 'OCEARA',   x: 470, y: 530, r: 42, ring: 78,  kind: 'ocean',    base: '#1e6fb8', dark: '#0a3a66', light: '#7cc4ff', accent: '#3fa9f5', moons: 1, relic: 'The First Chart' },
  { id: 'nivalis',  name: 'NIVALIS',  x: 360, y: 400, r: 34, ring: 66,  kind: 'ice',      base: '#bcd9ea', dark: '#5f89a8', light: '#ffffff', accent: '#8fd0ff', moons: 0 },
  { id: 'veyl',     name: 'VEYL',     x: 700, y: 140, r: 30, ring: 60,  kind: 'dark',     base: '#4a3a6e', dark: '#1d1233', light: '#9a86d6', accent: '#7a5fd0', moons: 1, relic: 'The Ember Lens', anomaly: 'signal' },
  { id: 'sable',    name: 'SABLE',    x: 400, y: 130, r: 28, ring: 58,  kind: 'basalt',   base: '#3c3f4a', dark: '#14161d', light: '#8a90a5', accent: '#6a7086', moons: 0 },
  { id: 'ithren',   name: 'ITHREN',   x: 1100, y: 170, r: 36, ring: 70, kind: 'jungle',   base: '#2e7d4f', dark: '#123f24', light: '#8fd6a8', accent: '#4fc978', moons: 1, relic: 'The Quiet Compass' },
  { id: 'cormor',   name: 'CORMOR',   x: 1120, y: 420, r: 32, ring: 64, kind: 'cratered', base: '#8a8078', dark: '#453e38', light: '#d8cfc2', accent: '#b0a294', moons: 2 },
  { id: 'ysolde',   name: 'YSOLDE',   x: 200, y: 560, r: 34, ring: 66,  kind: 'violet',   base: '#7a4fb0', dark: '#3a1f5e', light: '#c9a5f2', accent: '#a86ee8', moons: 0, relic: 'The Star Seed' },
  { id: 'brakka',   name: 'BRAKKA',   x: 700, y: 630, r: 30, ring: 62,  kind: 'volcanic', base: '#8e1f16', dark: '#3d0a06', light: '#ff8a5c', accent: '#e84a30', moons: 0 },
  { id: 'halcyon',  name: 'HALCYON',  x: 920, y: 620, r: 40, ring: 76,  kind: 'golden',   base: '#d8a93c', dark: '#7a5a14', light: '#ffe9a8', accent: '#f2c14e', moons: 1, relic: 'The Last Orrery' },
];

// The six relics. Each lives in a relic vault on one world and can only
// be taken by the rover — never from orbit.
export const RELICS = [
  { name: 'The First Chart',  world: 'oceara' },
  { name: 'The Hollow Bell',  world: 'kargath' },
  { name: 'The Ember Lens',   world: 'veyl' },
  { name: 'The Quiet Compass', world: 'ithren' },
  { name: 'The Star Seed',    world: 'ysolde' },
  { name: 'The Last Orrery',  world: 'halcyon' },
];

// Three hidden sites per world: 36 in all. kind drives the icon and the
// log line; the vault always holds that world's relic.
export const SITE_KINDS = {
  cache:      { label: 'FUEL CACHE',    icon: '◆', colour: '#59e39a' },
  derelict:   { label: 'DERELICT',      icon: '▣', colour: '#c9a5f2' },
  storm:      { label: 'STORM',         icon: '≋', colour: '#54d8ff' },
  vault:      { label: 'RELIC VAULT',   icon: '✦', colour: '#ffc93d' },
  observatory:{ label: 'OBSERVATORY',   icon: '◎', colour: '#8fd0ff' },
  wreck:      { label: 'WRECK',         icon: '✕', colour: '#ff8a5c' },
};

export const WORLD_SITES = {
  pyrrhos:  [['cache', 'Ashen Fuel Cache'], ['storm', 'Pyrrhos Flare Storm'], ['observatory', 'Pyrrhos Sunwatch']],
  kargath:  [['vault', 'Bell Vault of Kargath'], ['cache', 'Dune Fuel Cache'], ['wreck', 'Wreck of the Kestrel']],
  ondarion: [['storm', 'Ondarion Band Storm'], ['observatory', 'Ring Observatory'], ['derelict', 'Derelict Ring Station']],
  oceara:   [['vault', 'Chart Vault of Oceara'], ['cache', 'Tide Fuel Cache'], ['derelict', 'Sunken Relay']],
  nivalis:  [['cache', 'Glacier Fuel Cache'], ['storm', 'Nivalis Whiteout'], ['observatory', 'Icefield Observatory']],
  veyl:     [['vault', 'Lens Vault of Veyl'], ['derelict', 'The Silent Ark'], ['wreck', 'Wreck of the Veyl']],
  sable:    [['wreck', 'Sable Impact Wreck'], ['cache', 'Basalt Fuel Cache'], ['observatory', 'Sable Deepwatch']],
  ithren:   [['vault', 'Compass Vault of Ithren'], ['derelict', 'Canopy Derelict'], ['cache', 'Jungle Fuel Cache']],
  cormor:   [['storm', 'Cormor Dust Storm'], ['wreck', 'Cormor Crater Wreck'], ['cache', 'Crater Fuel Cache']],
  ysolde:   [['vault', 'Seed Vault of Ysolde'], ['observatory', 'Violet Observatory'], ['derelict', 'Ysolde Derelict']],
  brakka:   [['storm', 'Brakka Ash Storm'], ['cache', 'Magma Fuel Cache'], ['wreck', 'Wreck of the Brakka']],
  halcyon:  [['vault', 'Orrery Vault of Halcyon'], ['observatory', 'Golden Observatory'], ['cache', 'Halcyon Fuel Cache']],
};

// The three-step anomaly spine. The Core is the only thing that can
// predict the blast: scanning it buys back 2 sols, once.
export const ANOMALY = [
  { id: 'signal', step: 1, name: 'THE SIGNAL',  world: 'veyl',     text: 'A repeating pulse from the dark side of Veyl.' },
  { id: 'ark',    step: 2, name: 'DERELICT ARK', world: 'ondarion', text: 'A dead ark adrift in the rings of Ondarion.' },
  { id: 'core',   step: 3, name: 'THE CORE',    world: 'brakka',   text: 'A burning heart inside Brakka — it knows when the star blows.' },
];

export const SHIP = {
  startX: 520, startY: 300,
  accel: 260,       // px/s^2 under thrust
  maxSpeed: 240,    // px/s
  damp: 0.985,      // velocity kept per frame at 60fps
  slingSpeed: 420,  // speed floor right after a slingshot
  slingMinSpeed: 150, // must be moving this fast to trigger a ring
};

// ---- lookups the rest of the game uses (kept here so no file repeats them) ----

export function worldById(id) {
  return WORLDS.find((w) => w.id === id) || null;
}

export function starPhase(solsLeft) {
  for (const p of STAR_PHASES) if (solsLeft >= p.minSols) return p;
  return STAR_PHASES[STAR_PHASES.length - 1];
}

export function relicForWorld(worldId) {
  const r = RELICS.find((x) => x.world === worldId);
  return r ? r.name : null;
}

export function burnCost(from, to) {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const d = Math.hypot(dx, dy);
  return d > 420 ? BURN_FUEL_FAR : BURN_FUEL_NEAR;
}

// A hop is "far" (costs a sol) when the two worlds are far apart.
export function hopCostsSol(from, to) {
  return Math.hypot(from.x - to.x, from.y - to.y) > 420;
}
