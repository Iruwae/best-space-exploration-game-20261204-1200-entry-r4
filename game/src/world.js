// The expedition: everything the game knows about this run, and nothing
// about drawing. Flight, rover, scan and render all read and write this
// one object, so a screenshot stage is just "set the state, draw it".

import {
  WORLDS, WORLD_SITES, RELICS, ANOMALY, FUEL_START, SOLS_START,
  CHAIN_MAX, SURVEY_DATA_BASE, SITE_DATA, RELIC_DATA, COMET_DATA,
  CORE_SOL_BONUS, ROVER_BATTERY,
} from './config.js';
import { mulberry32, hashSeed, ringPoint } from './random.js';

export function newExpedition(seed) {
  const rand = mulberry32(hashSeed(seed));
  const worlds = WORLDS.map((w) => ({
    ...w,
    surveyed: false,
    sites: WORLD_SITES[w.id].map(([kind, name]) => {
      const p = ringPoint(rand, w.x, w.y, w.r + 14 + rand() * 26);
      return { kind, name, x: p.x, y: p.y, revealed: false, salvaged: false };
    }),
  }));
  return {
    seed,
    mode: 'orbit', // 'orbit' | 'rover' | 'won' | 'lost'
    sols: SOLS_START,
    fuel: FUEL_START,
    data: 0,
    chain: 0,
    burnsSinceSling: 0,
    relics: [],          // names banked
    surveyedCount: 0,
    sitesFound: 0,
    anomalyStep: 0,      // 0..3, how far along Signal -> Ark -> Core
    coreBonusUsed: false,
    comet: { x: -80, y: 120, vx: 55, vy: 18, active: true, taken: false },
    worlds,
    ship: { x: 520, y: 300, vx: 0, vy: 0, angle: -0.5, thrusting: false },
    target: null,        // world id the player is flying to
    scan: null,          // { x, y, r, max } while a scan ring expands
    banner: null,        // { title, sub, until } discovery banner
    rover: null,         // rover state while landed, else null
    log: [],
    events: [],          // short feed for the HUD ticker
    time: 0,
    cause: null,         // 'supernova' | 'fuel' when lost
    finalScore: 0,
  };
}

export function worldOf(exp, id) {
  return exp.worlds.find((w) => w.id === id) || null;
}

export function addLog(exp, title, text) {
  exp.log.unshift({ title, text, at: exp.time });
  if (exp.log.length > 6) exp.log.length = 6;
}

export function showBanner(exp, title, sub, seconds) {
  exp.banner = { title, sub, until: exp.time + (seconds || 3.2) };
}

export function addData(exp, amount, why) {
  exp.data += amount;
  exp.events.unshift({ text: `+${amount} DATA — ${why}`, at: exp.time });
  if (exp.events.length > 4) exp.events.length = 4;
}

// ---- expedition actions: survey, sols, win/lose ----

export function surveyWorld(exp, world) {
  if (world.surveyed) return false;
  world.surveyed = true;
  exp.surveyedCount += 1;
  const payout = SURVEY_DATA_BASE * Math.max(1, exp.chain);
  addData(exp, payout, `SURVEY ${world.name} ×${Math.max(1, exp.chain)}`);
  addLog(exp, `SURVEYED ${world.name}`, `${world.kind} world charted — chain ×${Math.max(1, exp.chain)}.`);
  return true;
}

export function revealSite(exp, site) {
  if (site.revealed) return false;
  site.revealed = true;
  exp.sitesFound += 1;
  addData(exp, SITE_DATA, `SITE FOUND — ${site.name}`);
  addLog(exp, site.name.toUpperCase(), `${site.kind} revealed by scan.`);
  return true;
}

export function bankRelic(exp, relicName) {
  if (exp.relics.includes(relicName)) return false;
  exp.relics.push(relicName);
  addData(exp, RELIC_DATA, `RELIC BANKED — ${relicName}`);
  addLog(exp, `RELIC: ${relicName.toUpperCase()}`, 'Recovered by rover. One of six.');
  showBanner(exp, `RELIC ${exp.relics.length}/6 — ${relicName.toUpperCase()}`, 'Banked by the rover. The vault is empty now.', 3.5);
  return true;
}

// Spend one sol. Returns false when the clock hits zero (supernova).
export function spendSol(exp, why) {
  exp.sols -= 1;
  exp.events.unshift({ text: `−1 SOL — ${why}`, at: exp.time });
  if (exp.events.length > 4) exp.events.length = 4;
  if (exp.sols <= 0) {
    exp.sols = 0;
    return false;
  }
  return true;
}

export function advanceAnomaly(exp) {
  if (exp.anomalyStep >= ANOMALY.length) return false;
  const step = ANOMALY[exp.anomalyStep];
  exp.anomalyStep += 1;
  if (step.id === 'core' && !exp.coreBonusUsed) {
    exp.coreBonusUsed = true;
    exp.sols = Math.min(12, exp.sols + CORE_SOL_BONUS);
    showBanner(exp, 'THE CORE — +2 SOLS', 'The burning heart predicts the blast. Two sols bought back.', 3.5);
  } else {
    showBanner(exp, step.name, step.text, 3.2);
  }
  addLog(exp, step.name, step.text);
  return true;
}

export function checkEnd(exp) {
  if (exp.mode === 'won' || exp.mode === 'lost') return;
  if (exp.sols <= 0) {
    exp.mode = 'lost';
    exp.cause = 'supernova';
    exp.finalScore = exp.data;
    return;
  }
  if (exp.fuel <= 0 && exp.mode === 'orbit') {
    exp.mode = 'lost';
    exp.cause = 'fuel';
    exp.finalScore = exp.data;
    return;
  }
  const allSurveyed = exp.surveyedCount >= 12;
  const allRelics = exp.relics.length >= RELICS.length;
  if (allSurveyed && allRelics) {
    exp.mode = 'won';
    exp.finalScore = exp.data * Math.max(1, exp.chain) + exp.relics.length * 250 + exp.sols * 100;
  }
}

export function bumpChain(exp) {
  exp.chain = Math.min(CHAIN_MAX, exp.chain + 1);
  exp.burnsSinceSling = 0;
}

export function noteBurn(exp) {
  exp.burnsSinceSling += 1;
  if (exp.burnsSinceSling >= 3) exp.chain = 0;
}
