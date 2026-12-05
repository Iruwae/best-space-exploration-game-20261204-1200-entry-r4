// ROVER SURFACE SALVAGE — the game's second mode, and the frame no other
// entry has. Land on any world (L) and the view drops to the surface:
// a side-view terrain in that world's own colours, a rover that drives
// left/right and hops, beacons marking the salvage sites. Relics can ONLY
// be taken here, never from orbit. The rover runs on a battery: drive too
// far and it limps back to the ship on its own — a decision, not a death.

import { ROVER_BATTERY, ROVER_DRAIN_MOVE, ROVER_DRAIN_IDLE, relicForWorld } from './config.js';
import { bankRelic, revealSite, addLog, showBanner, addData, spendSol, checkEnd } from './world.js';

// Land the rover on a world. Costs 1 sol — the landing is the price of
// the relic. Returns false when there is nothing to land for.
export function landRover(exp, world) {
  if (exp.mode !== 'orbit' || !world) return false;
  const d = Math.hypot(exp.ship.x - world.x, exp.ship.y - world.y);
  if (d > world.r + 60) {
    showBanner(exp, 'TOO FAR TO LAND', `Fly closer to ${world.name} first — within its gravity ring.`, 2.4);
    return false;
  }
  const pending = world.sites.filter((s) => !s.salvaged);
  if (pending.length === 0) {
    showBanner(exp, `${world.name.toUpperCase()} — NOTHING LEFT`, 'Every site here is already salvaged.', 2.2);
    return false;
  }
  // landing costs a sol — the price of the relic. If the clock dies here,
  // the landing never happens.
  if (!spendSol(exp, `LAND → ${world.name}`)) {
    checkEnd(exp);
    return false;
  }
  exp.mode = 'rover';
  exp.rover = {
    world,
    x: 90,            // rover starts at the left edge of the surface
    y: 0,            // set by terrain height on first step
    vx: 0,
    vy: 0,
    onGround: true,
    battery: ROVER_BATTERY,
    facing: 1,
    sites: pending.map((s) => ({ ...s, sx: 0 })), // sx set by layout below
  };
  // lay the pending sites out along the surface, left to right
  const spots = [330, 620, 950, 1140];
  exp.rover.sites.forEach((s, i) => {
    s.sx = spots[Math.min(i, spots.length - 1)];
  });
  showBanner(exp, `ROVER DOWN — ${world.name.toUpperCase()}`, 'Drive to the beacons. Relics only come from the surface.', 3.0);
  addLog(exp, `LANDED ${world.name.toUpperCase()}`, 'Rover on the surface. Watch the battery.');
  return true;
}

export function stepRover(exp, dt, input) {
  const r = exp.rover;
  if (!r || exp.mode !== 'rover') return;
  const speed = 170; // px/s across the surface
  let move = 0;
  if (input.left) move -= 1;
  if (input.right) move += 1;
  r.vx = move * speed;
  r.facing = move !== 0 ? move : r.facing;
  r.x += r.vx * dt;
  r.x = Math.max(36, Math.min(1244, r.x));
  // a small hop: Space while on the ground
  if (input.jump && r.onGround) {
    r.vy = -260;
    r.onGround = false;
  }
  if (!r.onGround) {
    r.vy += 640 * dt;
    r.y += r.vy * dt;
    if (r.y >= 0) {
      r.y = 0;
      r.vy = 0;
      r.onGround = true;
    }
  }
  // battery: driving costs more than standing still (~45 s of driving)
  const drain = move !== 0 ? ROVER_DRAIN_MOVE : ROVER_DRAIN_IDLE;
  r.battery = Math.max(0, r.battery - drain * dt);
  // salvage: reach a beacon and the site is yours
  for (const s of r.sites) {
    if (s.salvaged) continue;
    if (Math.abs(r.x - s.sx) < 42 && r.onGround) {
      s.salvaged = true;
      const real = r.world.sites.find((w) => w.name === s.name);
      if (real) {
        real.salvaged = true;
        if (!real.revealed) revealSite(exp, real);
      }
      if (s.kind === 'vault') {
        const relic = relicForWorld(r.world.id);
        if (relic) bankRelic(exp, relic);
      } else if (s.kind === 'cache') {
        exp.fuel = Math.min(100, exp.fuel + 18);
        addData(exp, 40, `FUEL CACHE — ${r.world.name}`);
        showBanner(exp, 'FUEL CACHE +18', `${r.world.name} — rover fuel cache recovered.`, 2.4);
      } else {
        addData(exp, 80, `SALVAGE — ${s.name}`);
        showBanner(exp, `SALVAGED — ${s.name.toUpperCase()}`, 'Rover recovery complete.', 2.4);
      }
    }
  }
  // battery dead: the rover limps home on its own, no penalty but the
  // landing is over — and the landing cost its sol already.
  if (r.battery <= 0) {
    returnToShip(exp, 'BATTERY EMPTY');
  }
}

export function returnToShip(exp, why) {
  if (!exp.rover) return;
  const world = exp.rover.world;
  exp.rover = null;
  exp.mode = 'orbit';
  exp.ship.x = world.x + world.r + 46;
  exp.ship.y = world.y - 20;
  exp.ship.vx = 0;
  exp.ship.vy = 0;
  showBanner(exp, `ROVER BACK ABOARD — ${why}`, `${world.name} surface left behind.`, 2.4);
}

// ---- surface terrain: a seeded ridgeline for the rover to drive on ----
// The terrain is a function of x (not stored geometry), so the renderer
// and the rover physics always agree about the ground height.

import { hashSeed, makeNoise, fbm } from './random.js';

export function terrainHeight(world, x) {
  const noise = makeNoise(hashSeed(world.id + ':terrain'));
  const base = 560; // ground line on the 720px surface view
  const hills = (fbm(noise, x * 0.006, 3.7) - 0.5) * 90;
  const bumps = (fbm(noise, x * 0.02, 9.1) - 0.5) * 26;
  // a crater near the middle of the surface, for shape
  const crater = -26 * Math.exp(-Math.pow((x - 640) / 90, 2));
  return base + hills + bumps + crater;
}

// Where the rover stands: its y is the terrain height at its x, minus hop.
export function roverGroundY(world, x) {
  return terrainHeight(world, x);
}
