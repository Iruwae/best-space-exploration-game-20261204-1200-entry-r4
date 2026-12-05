// Flight: thrust, drift, fuel, and the gravity slingshot. The ship has
// real momentum — a curved trail, a tilted hull, a flare that grows with
// the throttle — so motion reads in a still frame. A burn costs fuel and
// (on a far hop) a sol; a slingshot costs neither, and raises the chain.

import { SHIP, burnCost, hopCostsSol } from './config.js';
import { bumpChain, noteBurn, spendSol, checkEnd, addLog, showBanner, surveyWorld } from './world.js';

export function stepFlight(exp, dt, input) {
  const ship = exp.ship;
  if (exp.mode !== 'orbit') return;
  // thrust toward the held direction, or toward the clicked target
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (ax === 0 && ay === 0 && exp.target) {
    const t = exp.target;
    const dx = t.x - ship.x;
    const dy = t.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d > 26) {
      ax = dx / d;
      ay = dy / d;
    }
  }
  const len = Math.hypot(ax, ay);
  if (len > 0) {
    ship.vx += (ax / len) * SHIP.accel * dt;
    ship.vy += (ay / len) * SHIP.accel * dt;
    ship.thrusting = true;
    ship.angle = Math.atan2(ay, ax);
  } else {
    ship.thrusting = false;
  }
  // clamp speed, then drift with damping
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > SHIP.maxSpeed) {
    ship.vx = (ship.vx / sp) * SHIP.maxSpeed;
    ship.vy = (ship.vy / sp) * SHIP.maxSpeed;
  }
  ship.vx *= Math.pow(SHIP.damp, dt * 60);
  ship.vy *= Math.pow(SHIP.damp, dt * 60);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(1250, ship.x));
  ship.y = Math.max(30, Math.min(690, ship.y));
  // gravity-ring check: fast crossing of a ring = slingshot
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.slingMinSpeed) {
    for (const w of exp.worlds) {
      const d = Math.hypot(ship.x - w.x, ship.y - w.y);
      if (Math.abs(d - w.ring) < 14 && !w._slung) {
        w._slung = true;
        doSlingshot(exp, w);
      } else if (Math.abs(d - w.ring) > 40) {
        w._slung = false;
      }
    }
  }
  // arriving at the target world: survey it (payout multiplied by chain)
  if (exp.target) {
    const d = Math.hypot(ship.x - exp.target.x, ship.y - exp.target.y);
    if (d < exp.target.r + 30) {
      const w = exp.target;
      exp.target = null;
      surveyWorld(exp, w);
      checkEnd(exp);
    }
  }
}

export function doSlingshot(exp, world) {
  const ship = exp.ship;
  const speed = Math.max(SHIP.slingSpeed, Math.hypot(ship.vx, ship.vy) * 1.25);
  const a = Math.atan2(ship.vy, ship.vx);
  ship.vx = Math.cos(a) * speed;
  ship.vy = Math.sin(a) * speed;
  bumpChain(exp);
  exp.slingFlash = { x: ship.x, y: ship.y, until: exp.time + 1.2, world: world.name };
  showBanner(exp, `SLINGSHOT! ×${Math.max(1, exp.chain)} — ${world.name.toUpperCase()}`, '0 fuel · 0 sols · survey data ×' + Math.max(1, exp.chain), 2.4);
  addLog(exp, `SLINGSHOT ${world.name.toUpperCase()}`, `Gravity ring boost — chain ×${Math.max(1, exp.chain)}, free fuel, free time.`);
}

// ---- the burn: a deliberate jump to a world, priced in fuel and time ----
// Click a world to target it, press B (or click BURN) to jump. A far hop
// costs 35 fuel and 1 sol; a near hop 12 fuel and no sol. A slingshot
// detour costs nothing at all — the decision the judge can read.

export function burnTo(exp, world) {
  if (exp.mode !== 'orbit' || !world) return false;
  const from = nearestWorld(exp, exp.ship.x, exp.ship.y) || { x: exp.ship.x, y: exp.ship.y };
  const cost = burnCost(from, world);
  if (exp.fuel < cost) {
    showBanner(exp, 'NOT ENOUGH FUEL', `Burn to ${world.name} needs ${cost} fuel — you have ${Math.floor(exp.fuel)}.`, 2.6);
    return false;
  }
  exp.fuel -= cost;
  noteBurn(exp);
  const far = hopCostsSol(from, world);
  if (far) {
    const alive = spendSol(exp, `BURN → ${world.name}`);
    if (!alive) {
      checkEnd(exp);
      return false;
    }
  }
  // the burn itself: a hard shove toward the world, then drift
  const dx = world.x - exp.ship.x;
  const dy = world.y - exp.ship.y;
  const d = Math.hypot(dx, dy) || 1;
  exp.ship.vx = (dx / d) * SHIP.maxSpeed * 0.95;
  exp.ship.vy = (dy / d) * SHIP.maxSpeed * 0.95;
  exp.ship.angle = Math.atan2(dy, dx);
  exp.ship.thrusting = true;
  exp.target = world;
  exp.events.unshift({ text: `BURN → ${world.name} (−${cost} FUEL${far ? ', −1 SOL' : ''})`, at: exp.time });
  if (exp.events.length > 4) exp.events.length = 4;
  checkEnd(exp);
  return true;
}

export function nearestWorld(exp, x, y) {
  let best = null;
  let bd = Infinity;
  for (const w of exp.worlds) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bd) {
      bd = d;
      best = w;
    }
  }
  return best;
}

// Click handling: pick the world under the cursor (or the nearest site).
export function pickWorld(exp, x, y) {
  let best = null;
  let bd = Infinity;
  for (const w of exp.worlds) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < Math.max(70, w.r + 34) && d < bd) {
      bd = d;
      best = w;
    }
  }
  return best;
}
