// SCAN — the expanding ring that answers. Press S (or click SCAN) and a
// ring grows from the ship; anything it touches is revealed: hidden sites
// light up with their names, the anomaly step advances when the ring
// reaches its world. Scanning is free — the cost of knowledge is flying
// there, not looking.

import { ANOMALY } from './config.js';
import { revealSite, advanceAnomaly, addLog, showBanner } from './world.js';

export function startScan(exp) {
  if (exp.mode !== 'orbit' || exp.scan) return false;
  exp.scan = { x: exp.ship.x, y: exp.ship.y, r: 12, max: 260, speed: 300 };
  return true;
}

export function stepScan(exp, dt) {
  const s = exp.scan;
  if (!s) return;
  s.r += s.speed * dt;
  // the ring reveals hidden sites it crosses
  for (const w of exp.worlds) {
    for (const site of w.sites) {
      if (site.revealed) continue;
      const d = Math.hypot(site.x - s.x, site.y - s.y);
      if (d < s.r + 10) {
        revealSite(exp, site);
        showBanner(exp, `${site.kind.toUpperCase()} DETECTED — ${w.name}`, site.name, 2.6);
      }
    }
  }
  // the ring advances the anomaly when it reaches the step's world
  if (exp.anomalyStep < ANOMALY.length) {
    const step = ANOMALY[exp.anomalyStep];
    const w = exp.worlds.find((x) => x.id === step.world);
    if (w) {
      const d = Math.hypot(w.x - s.x, w.y - s.y);
      if (d < s.r + w.r) {
        advanceAnomaly(exp);
      }
    }
  }
  if (s.r >= s.max) exp.scan = null;
}

// ---- comet: a periodic bonus that keeps the middle of the frame alive ----
// The comet crosses the system on a slow diagonal. Fly into it while it
// passes and the Wayfinder scoops +150 data. It is the one moving thing
// that is not the ship, and the reason the cover frame is never empty.

import { COMET_DATA } from './config.js';
import { addData } from './world.js';

export function stepComet(exp, dt) {
  const c = exp.comet;
  if (!c.active) return;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (c.x > 1360 || c.y > 800) {
    // loop it back to the far side on a fixed re-entry lane
    c.x = -80;
    c.y = 120;
    c.taken = false;
  }
  if (!c.taken && exp.mode === 'orbit') {
    const d = Math.hypot(exp.ship.x - c.x, exp.ship.y - c.y);
    if (d < 46) {
      c.taken = true;
      addData(exp, COMET_DATA, 'COMET INTERCEPT');
      showBanner(exp, 'COMET INTERCEPT +150 DATA', 'The Wayfinder scoops the tail of the long comet.', 2.6);
    }
  }
}
