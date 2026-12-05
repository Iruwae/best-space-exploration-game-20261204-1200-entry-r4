// MAIN — wires the loop together. One frame: read input, step the mode
// (orbit flight / rover surface), step the scan and the comet, update the
// big DOM HUD, draw the canvas. In shot mode (?shot=cover|scan|rover|
// decision) the state is staged once and painted once — no loop, no
// waiting — so a headless screenshot always catches the staged frame.

import { CANVAS_W, CANVAS_H, RELIC_TOTAL, WORLD_TOTAL } from './config.js';
import { newExpedition, checkEnd } from './world.js';
import { render, drawMinimap } from './render.js';
import { stepFlight, burnTo, pickWorld } from './flight.js';
import { stepRover, landRover, returnToShip } from './rover.js';
import { startScan, stepScan, stepComet } from './scan.js';
import { renderLog, renderTicker, renderBanner, renderEnd } from './log.js';
import { newInput, bindInput, takePress } from './input.js';
import { sfx, sfxAlarm } from './audio.js';
import { stageShot, SHOT_NAMES } from './shots.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const SEED = params.get('seed') || '1';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const mctx = minimap ? minimap.getContext('2d') : null;

const exp = newExpedition(SEED);
exp.trail = [];
const input = newInput();

const hud = {
  sols: document.getElementById('hud-sols'),
  fuel: document.getElementById('hud-fuel'),
  data: document.getElementById('hud-data'),
  chain: document.getElementById('hud-chain'),
  relics: document.getElementById('hud-relics'),
  worlds: document.getElementById('hud-worlds'),
  battery: document.getElementById('hud-battery'),
  batteryRow: document.getElementById('row-battery'),
  log: document.getElementById('log'),
  ticker: document.getElementById('ticker'),
  banner: document.getElementById('banner'),
  end: document.getElementById('end'),
  decision: document.getElementById('decision'),
  clock: document.getElementById('clock'),
};

function updateHud() {
  if (hud.sols) {
    hud.sols.textContent = String(Math.max(0, exp.sols)).padStart(2, '0');
    hud.clock.classList.toggle('danger', exp.sols <= 3);
  }
  if (hud.fuel) hud.fuel.textContent = String(Math.max(0, Math.floor(exp.fuel)));
  if (hud.data) hud.data.textContent = exp.data.toLocaleString();
  if (hud.chain) hud.chain.textContent = '×' + Math.max(1, exp.chain);
  if (hud.relics) hud.relics.textContent = `${exp.relics.length}/${RELIC_TOTAL}`;
  if (hud.worlds) hud.worlds.textContent = `${exp.surveyedCount}/${WORLD_TOTAL}`;
  if (hud.batteryRow) {
    const inRover = exp.mode === 'rover' && exp.rover;
    hud.batteryRow.style.display = inRover ? 'flex' : 'none';
    if (inRover) hud.battery.textContent = Math.floor(exp.rover.battery) + '%';
  }
  renderLog(hud.log, exp);
  renderTicker(hud.ticker, exp);
  renderBanner(hud.banner, exp);
  renderEnd(hud.end, exp);
  renderDecision();
  if (mctx) drawMinimap(mctx, exp);
}

function renderDecision() {
  const el = hud.decision;
  if (!el) return;
  const d = exp.decision;
  if (!d || exp.mode !== 'orbit') {
    el.classList.remove('show');
    el.innerHTML = '';
    return;
  }
  el.classList.add('show');
  el.innerHTML = '<div class="dec-title">CHOOSE YOUR ROUTE — EVERY PRICE IS IN TIME</div>' +
    d.options.map((o) => {
      const afford = o.key === 'burn' ? exp.fuel >= o.fuel : true;
      return `<div class="dec-opt${afford ? '' : ' nofuel'}"><b>${o.label} → ${o.dest}</b>
        <span>${o.fuel} FUEL · ${o.sols} SOL · CHAIN ${o.chain}</span>
        <i>${o.note}</i></div>`;
    }).join('');
}

// ---- one simulation step (dt in seconds) ----
let lastAlarmSol = 99;

function step(dt) {
  exp.time += dt;
  if (exp.mode === 'orbit') {
    stepFlight(exp, dt, input);
    stepScan(exp, dt);
    stepComet(exp, dt);
    // trail: keep the last 26 ship positions for the curved wake
    exp.trail.push({ x: exp.ship.x, y: exp.ship.y });
    if (exp.trail.length > 26) exp.trail.shift();
    // alarm the first time the clock drops to 3
    if (exp.sols <= 3 && lastAlarmSol > 3) sfxAlarm();
    lastAlarmSol = exp.sols;
    // presses
    if (takePress(input, 'scan')) {
      if (startScan(exp)) sfx('scan');
    }
    if (takePress(input, 'burn') && exp.target) {
      if (burnTo(exp, exp.target)) sfx('burn');
    }
    if (takePress(input, 'land')) {
      const near = pickWorld(exp, exp.ship.x, exp.ship.y);
      if (near && landRover(exp, near)) sfx('land');
    }
  } else if (exp.mode === 'rover') {
    stepRover(exp, dt, input);
    if (takePress(input, 'escape')) returnToShip(exp, 'MANUAL RETURN');
  }
  checkEnd(exp);
  updateHud();
  render(ctx, exp);
}

// ---- boot: click-to-target, the loop, and the shot path ----

bindInput(input, canvas, {
  click(x, y) {
    if (exp.mode !== 'orbit') return;
    const w = pickWorld(exp, x, y);
    if (w) {
      exp.target = w;
      sfx('discover');
      updateHud();
      render(ctx, exp);
    }
  },
});

// keyboard shortcuts that need the expedition, not just the input state
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    // M: toggle the minimap labels — tiny, but some players want them off
    const mm = document.getElementById('minimap-wrap');
    if (mm) mm.style.display = mm.style.display === 'none' ? 'block' : 'none';
  }
});

let last = performance.now();

function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  requestAnimationFrame(loop);
}

// The game object, for play-testing and for headless screenshots that
// advance the frame by hand (headless shells do not fire rAF).
window.GAME = {
  exp,
  input,
  step(dt) {
    step(dt || 1 / 60);
  },
  render() {
    updateHud();
    render(ctx, exp);
  },
};

if (SHOT && SHOT_NAMES.includes(SHOT)) {
  // shot mode: stage, paint once, do not start the loop — the frame is
  // frozen exactly as staged, whatever the browser does next.
  stageShot(exp, SHOT);
  exp.time = 0;
  updateHud();
  render(ctx, exp);
} else {
  // live play: a short opening log, then the loop
  updateHud();
  render(ctx, exp);
  requestAnimationFrame(loop);
}
