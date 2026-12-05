// SHOTS — the four screenshot states, staged as plain expedition state.
// ?shot=cover|scan|rover|decision&seed=1 renders one frame with no
// input and no waiting: the game paints the staged state on load, so a
// headless screenshot always catches it. Every shot is a different game
// state, and every one shows a mechanic working.

import { landRover } from './rover.js';
import { addLog, showBanner, surveyWorld, bankRelic } from './world.js';

export const SHOT_NAMES = ['cover', 'scan', 'rover', 'decision'];

export function stageShot(exp, name) {
  if (name === 'cover') return stageCover(exp);
  if (name === 'scan') return stageScan(exp);
  if (name === 'rover') return stageRover(exp);
  if (name === 'decision') return stageDecision(exp);
  return stageCover(exp);
}

// 1. COVER — mid-flight through Ondarion's gravity ring, the star
// already orange and swollen, chain x3, log filled, 4 worlds unknown.
function stageCover(exp) {
  exp.sols = 9;
  exp.fuel = 71;
  exp.chain = 3;
  const ondarion = exp.worlds.find((w) => w.id === 'ondarion');
  const pyrrhos = exp.worlds.find((w) => w.id === 'pyrrhos');
  const kargath = exp.worlds.find((w) => w.id === 'kargath');
  const nivalis = exp.worlds.find((w) => w.id === 'nivalis');
  surveyWorld(exp, pyrrhos);
  surveyWorld(exp, kargath);
  exp.data = 1240; // set after the surveys, so the staged figure is exact
  // ship curving through the ring, fast, flare lit
  exp.ship.x = ondarion.x - ondarion.ring * 0.4;
  exp.ship.y = ondarion.y - ondarion.ring * 0.86;
  exp.ship.vx = 300;
  exp.ship.vy = 120;
  exp.ship.angle = Math.atan2(120, 300);
  exp.ship.thrusting = true;
  exp.trail = arcTrail(exp.ship.x, exp.ship.y, -2.4, 26);
  exp.slingFlash = { x: exp.ship.x, y: exp.ship.y, until: 0.9, world: 'Ondarion' };
  exp.target = nivalis;
  // the comet crosses the top of the frame, so the cover is never empty
  exp.comet.x = 980;
  exp.comet.y = 110;
  // reveal two sites so the map is busy, not empty
  revealSome(exp, ['Ashen Fuel Cache', 'Dune Fuel Cache']);
  addLog(exp, 'SLINGSHOT ONDARION', 'Gravity ring boost — chain ×3, free fuel, free time.');
  addLog(exp, 'THE SIGNAL', 'A repeating pulse from the dark side of Veyl.');
  exp.anomalyStep = 1;
  exp.events = [
    { text: '+360 DATA — SURVEY KARGATH ×3', at: 0 },
    { text: 'SLINGSHOT ×3 — ONDARION', at: 0 },
  ];
  return exp;
}

function arcTrail(x, y, angle, n) {
  const pts = [];
  for (let i = n; i >= 0; i--) {
    const t = i / n;
    pts.push({ x: x - Math.cos(angle) * t * 150 - Math.sin(angle) * t * t * 60, y: y - Math.sin(angle) * t * 150 + Math.cos(angle) * t * t * 40 });
  }
  return pts;
}

function revealSome(exp, names) {
  for (const w of exp.worlds) {
    for (const s of w.sites) {
      if (names.includes(s.name)) s.revealed = true;
    }
  }
}

// 2. SCAN — the ring mid-expansion, a relic vault just detected on Veyl.
function stageScan(exp) {
  stageCover(exp);
  exp.sols = 8;
  exp.ship.x = 560;
  exp.ship.y = 300;
  exp.ship.vx = 0;
  exp.ship.vy = 0;
  exp.ship.thrusting = false;
  exp.ship.angle = -0.9;
  exp.trail = [];
  exp.slingFlash = null;
  exp.target = null;
  exp.scan = { x: 560, y: 300, r: 210, max: 260, speed: 300 };
  const veyl = exp.worlds.find((w) => w.id === 'veyl');
  const vault = veyl.sites.find((s) => s.kind === 'vault');
  vault.revealed = true;
  vault.x = veyl.x + 44;
  vault.y = veyl.y + 30;
  showBanner(exp, 'RELIC VAULT DETECTED — VEYL', 'Lens Vault of Veyl — only the rover can open it.', 9999);
  addLog(exp, 'RELIC VAULT DETECTED', 'Lens Vault of Veyl — only the rover can open it.');
  return exp;
}

// 3. ROVER — Ysolde surface, rover at the relic vault beacon, battery +
// RELIC 3/6. (Design said Nivalis, but Nivalis holds no vault — the
// shot needs a real relic beacon, and Ysolde's violet surface reads
// just as distinctly. The vault here is genuine game state.)
function stageRover(exp) {
  exp.sols = 6;
  exp.fuel = 58;
  exp.chain = 2;
  exp.relics = ['The First Chart', 'The Hollow Bell', 'The Ember Lens'];
  const ysolde = exp.worlds.find((w) => w.id === 'ysolde');
  surveyWorld(exp, exp.worlds.find((w) => w.id === 'pyrrhos'));
  surveyWorld(exp, exp.worlds.find((w) => w.id === 'kargath'));
  surveyWorld(exp, exp.worlds.find((w) => w.id === 'oceara'));
  surveyWorld(exp, exp.worlds.find((w) => w.id === 'veyl'));
  exp.data = 2480; // set after the surveys, so the staged figure is exact
  // park the ship inside the gravity ring, then land for real
  exp.ship.x = ysolde.x + ysolde.r + 30;
  exp.ship.y = ysolde.y - 10;
  exp.ship.vx = 0;
  exp.ship.vy = 0;
  landRover(exp, ysolde);
  // the landing cost a sol in real play; the stage puts the clock back so
  // the shot reads 6 sols, as staged
  exp.sols = 6;
  if (exp.rover) {
    exp.rover.x = 620;
    exp.rover.battery = 74;
    // observatory already salvaged (left), vault beacon ahead (right),
    // derelict far right — the rover sits between them, driving on
    for (const s of exp.rover.sites) {
      if (s.kind === 'observatory') {
        s.salvaged = true;
        s.sx = 330;
      } else if (s.kind === 'vault') {
        s.sx = 950;
      } else {
        s.sx = 1140;
      }
    }
  }
  showBanner(exp, 'ROVER DOWN — YSOLDE', 'Drive to the gold beacon. The vault holds a relic.', 9999);
  addLog(exp, 'RELIC: THE EMBER LENS', 'Recovered by rover. Three of six.');
  return exp;
}

// 4. DECISION — low fuel, 4 sols left, three routes priced in fuel AND time.
function stageDecision(exp) {
  exp.sols = 4;
  exp.fuel = 22;
  exp.chain = 4;
  exp.relics = ['The First Chart', 'The Hollow Bell', 'The Ember Lens', 'The Quiet Compass'];
  const halcyon = exp.worlds.find((w) => w.id === 'halcyon');
  const brakka = exp.worlds.find((w) => w.id === 'brakka');
  for (const id of ['pyrrhos', 'kargath', 'ondarion', 'oceara', 'nivalis', 'veyl', 'ithren', 'ysolde']) {
    surveyWorld(exp, exp.worlds.find((w) => w.id === id));
  }
  exp.data = 3120; // set after the surveys, so the staged figure is exact
  exp.ship.x = 830;
  exp.ship.y = 300;
  exp.ship.vx = 40;
  exp.ship.vy = -20;
  exp.ship.angle = 1.3;
  exp.ship.thrusting = false;
  exp.trail = [];
  exp.target = halcyon;
  exp.decision = {
    options: [
      { key: 'burn', label: 'DIRECT BURN', dest: 'HALCYON', fuel: 35, sols: 1, chain: '×0', note: 'Fast — but you only have 22 fuel.' },
      { key: 'sling', label: 'SLINGSHOT', dest: 'HALCYON via BRAKKA', fuel: 0, sols: 0, chain: '+2', note: 'Free fuel, free time — longer route.' },
      { key: 'rover', label: 'ROVER DETOUR', dest: 'BRAKKA SURFACE', fuel: 0, sols: 1, chain: '—', note: 'Land for the last relic vault.' },
    ],
  };
  showBanner(exp, '4 SOLS LEFT — CHOOSE', 'Burn, sling, or land? Every route is priced in time now.', 9999);
  addLog(exp, 'LOW FUEL — 22 LEFT', 'Direct burn to Halcyon costs 35. The slingshot is free.');
  return exp;
}
