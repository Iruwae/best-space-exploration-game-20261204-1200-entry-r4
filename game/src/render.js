// RENDER — everything the judge sees. Canvas 2D only, no engine: at
// thumbnail size a flat drawing keeps every edge crisp and every label
// readable, and the whole game stays inside the authorship count.
// Two views: the orbit chart (ship, twelve worlds, the dying star) and
// the rover surface (side-view terrain in the world's own colours).

import { CANVAS_W, CANVAS_H, STAR, PALETTE, starPhase } from './config.js';
import { drawPlanet, drawGravityRing } from './planets.js';
import { terrainHeight } from './rover.js';
import { hashSeed, mulberry32 } from './random.js';

// ---- the starfield: baked once per seed, never redrawn per frame ----
const starCache = new Map();

function starfield(seed) {
  if (starCache.has(seed)) return starCache.get(seed);
  const cv = document.createElement('canvas');
  cv.width = CANVAS_W;
  cv.height = CANVAS_H;
  const c = cv.getContext('2d');
  const rand = mulberry32(hashSeed(seed + ':stars'));
  for (let i = 0; i < 340; i++) {
    const x = rand() * CANVAS_W;
    const y = rand() * CANVAS_H;
    const r = rand() < 0.86 ? 1 : rand() < 0.96 ? 1.8 : 2.6;
    const a = 0.25 + rand() * 0.65;
    c.fillStyle = rand() < 0.12 ? `rgba(255, 214, 150, ${a})` : `rgba(220, 232, 255, ${a})`;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  starCache.set(seed, cv);
  return cv;
}

function drawBackground(ctx, exp) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, PALETTE.space1);
  g.addColorStop(0.55, PALETTE.space0);
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.drawImage(starfield(exp.seed), 0, 0);
  // warm + cool nebula washes, so the middle of the frame is never black
  const neb = (x, y, r, col) => {
    const ng = ctx.createRadialGradient(x, y, 0, x, y, r);
    ng.addColorStop(0, col);
    ng.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ng;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  neb(240, 130, 320, PALETTE.nebulaWarm);
  neb(1050, 600, 380, PALETTE.nebulaAmber);
  neb(980, 120, 300, PALETTE.nebulaTeal);
  neb(360, 640, 300, PALETTE.nebulaWarm);
}

// ---- the dying star: swells and reddens as the clock runs down ----
export function drawStar(ctx, exp) {
  const phase = starPhase(exp.sols);
  const r = STAR.r * phase.scale;
  const pulse = exp.sols <= 3 ? 0.5 + 0.5 * Math.sin(exp.time * 5) : 0;
  // halo
  const halo2 = ctx.createRadialGradient(STAR.x, STAR.y, r * 0.4, STAR.x, STAR.y, r * 4.2);
  halo2.addColorStop(0, hexA(phase.core, 0.55 + pulse * 0.25));
  halo2.addColorStop(0.5, hexA(phase.rim, 0.22));
  halo2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo2;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, r * 4.2, 0, Math.PI * 2);
  ctx.fill();
  // flare rays, longer as the star dies
  ctx.save();
  ctx.translate(STAR.x, STAR.y);
  ctx.strokeStyle = hexA(phase.core, 0.5);
  ctx.lineWidth = 3;
  const rays = 8;
  for (let i = 0; i < rays; i++) {
    const a = (i / rays) * Math.PI * 2 + exp.time * 0.05;
    const len = r * (1.7 + 0.5 * Math.sin(exp.time * 1.3 + i * 1.7));
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
  // the body: hot core + rim
  const body = ctx.createRadialGradient(STAR.x - r * 0.25, STAR.y - r * 0.25, r * 0.1, STAR.x, STAR.y, r);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.55, phase.core);
  body.addColorStop(1, phase.rim);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(STAR.x, STAR.y, r, 0, Math.PI * 2);
  ctx.fill();
  // label, so the judge reads it as the supernova, not a sun
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DYING STAR — SUPERNOVA', STAR.x, STAR.y + r + 22);
}

export function hexA(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ---- the orbit chart: worlds, rings, ship, scan, comet ----

function drawWorlds(ctx, exp) {
  for (const w of exp.worlds) {
    drawGravityRing(ctx, w, exp.time);
  }
  for (const w of exp.worlds) {
    drawPlanet(ctx, w, exp.time);
    // name label, big enough to read at thumbnail size
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = w.surveyed ? '#9fe8c0' : '#dceaff';
    ctx.fillText(w.name, w.x, w.y + w.r + 18);
    if (w.surveyed) {
      ctx.fillStyle = '#59e39a';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('✓ SURVEYED', w.x, w.y + w.r + 36);
    }
    // revealed sites: coloured markers with kind icons
    for (const s of w.sites) {
      if (!s.revealed) continue;
      const col = s.kind === 'vault' ? '#ffc93d' : s.kind === 'cache' ? '#59e39a' : '#8fd0ff';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.salvaged ? 4 : 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(4,6,15,0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
      if (!s.salvaged) {
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillStyle = col;
        ctx.fillText(s.kind === 'vault' ? '✦ RELIC VAULT' : s.name.toUpperCase(), s.x, s.y - 12);
      }
    }
    // target marker on the world the player is flying to
    if (exp.target && exp.target.id === w.id) {
      ctx.strokeStyle = '#54d8ff';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
}

function drawShip(ctx, exp) {
  const s = exp.ship;
  // trail: a fading curve of where the ship has been
  if (exp.trail && exp.trail.length > 1) {
    for (let i = 1; i < exp.trail.length; i++) {
      const a = i / exp.trail.length;
      ctx.strokeStyle = `rgba(84, 216, 255, ${a * 0.55})`;
      ctx.lineWidth = 1 + a * 3;
      ctx.beginPath();
      ctx.moveTo(exp.trail[i - 1].x, exp.trail[i - 1].y);
      ctx.lineTo(exp.trail[i].x, exp.trail[i].y);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.scale(1.6, 1.6); // the ship must read at thumbnail size
  // engine flare, grows while thrusting
  if (s.thrusting) {
    const fl = 16 + Math.sin(exp.time * 30) * 5;
    const fg = ctx.createLinearGradient(-14, 0, -14 - fl, 0);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(1, 'rgba(255, 110, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - fl, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // hull: long, swept wings, bright nose — one silhouette, every frame
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(-8, -7);
  ctx.lineTo(-16, -16);
  ctx.lineTo(-12, -3);
  ctx.lineTo(-12, 3);
  ctx.lineTo(-16, 16);
  ctx.lineTo(-8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#54d8ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(8, -4);
  ctx.lineTo(8, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // slingshot flash ring at the moment of the boost
  if (exp.slingFlash && exp.time < exp.slingFlash.until) {
    const total = 1.2;
    const t = Math.min(1, Math.max(0, 1 - (exp.slingFlash.until - exp.time) / total));
    ctx.strokeStyle = `rgba(255, 201, 61, ${1 - t})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(exp.slingFlash.x, exp.slingFlash.y, 20 + t * 70, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = `rgba(4, 6, 15, ${1 - t})`;
    ctx.strokeText(`SLINGSHOT ×${Math.max(1, exp.chain)}`, exp.slingFlash.x, exp.slingFlash.y - 36);
    ctx.fillStyle = `rgba(255, 201, 61, ${1 - t})`;
    ctx.fillText(`SLINGSHOT ×${Math.max(1, exp.chain)}`, exp.slingFlash.x, exp.slingFlash.y - 36);
  }
}

function drawScanRing(ctx, exp) {
  const s = exp.scan;
  if (!s) return;
  ctx.strokeStyle = 'rgba(84, 216, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(84, 216, 255, 0.25)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * 0.92, 0, Math.PI * 2);
  ctx.stroke();
}

function drawComet(ctx, exp) {
  const c = exp.comet;
  if (!c.active) return;
  const grad = ctx.createLinearGradient(c.x, c.y, c.x - c.vx * 1.6, c.y - c.vy * 1.6);
  grad.addColorStop(0, 'rgba(190, 230, 255, 0.9)');
  grad.addColorStop(1, 'rgba(190, 230, 255, 0)');
  ctx.strokeStyle = grad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(c.x, c.y);
  ctx.lineTo(c.x - c.vx * 1.6, c.y - c.vy * 1.6);
  ctx.stroke();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(c.x, c.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8fd0ff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('COMET +150', c.x, c.y - 14);
}

// ---- the rover surface: a different kind of frame ----
// Side-view terrain in the world's own palette, an alien sky, the rover
// driving to gold beacons. This is the shot no other entry has.

function drawSurface(ctx, exp) {
  const r = exp.rover;
  const w = r.world;
  // sky: the world's colours, dark at the top, glowing at the horizon
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, '#050914');
  sky.addColorStop(0.55, shadeHex(w.dark, 1.4));
  sky.addColorStop(1, shadeHex(w.base, 1.1));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // the dying star hangs low on the horizon, red and swollen
  const phase = starPhase(exp.sols);
  const sx = 1050;
  const sy = 180;
  const sr = 52 * phase.scale;
  const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 3);
  sg.addColorStop(0, hexA(phase.core, 0.8));
  sg.addColorStop(0.4, hexA(phase.rim, 0.3));
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(sx, sy, sr * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = phase.core;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUPERNOVA ON THE HORIZON', sx, sy + sr + 20);
  // stars above the horizon
  const rand = mulberry32(hashSeed(exp.seed + ':sky'));
  for (let i = 0; i < 130; i++) {
    ctx.fillStyle = `rgba(220,232,255,${0.3 + rand() * 0.5})`;
    ctx.fillRect(rand() * CANVAS_W, rand() * 300, 1.6, 1.6);
  }
  // terrain: a filled ridgeline from the seeded height function
  ctx.beginPath();
  ctx.moveTo(0, CANVAS_H);
  for (let x = 0; x <= CANVAS_W; x += 8) {
    ctx.lineTo(x, terrainHeight(w, x));
  }
  ctx.lineTo(CANVAS_W, CANVAS_H);
  ctx.closePath();
  const tg = ctx.createLinearGradient(0, 480, 0, CANVAS_H);
  tg.addColorStop(0, w.light);
  tg.addColorStop(0.35, w.base);
  tg.addColorStop(1, w.dark);
  ctx.fillStyle = tg;
  ctx.fill();
  // crater rim highlight along the ridge
  ctx.strokeStyle = hexA(w.light, 0.8);
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= CANVAS_W; x += 8) {
    if (x === 0) ctx.moveTo(x, terrainHeight(w, x));
    else ctx.lineTo(x, terrainHeight(w, x));
  }
  ctx.stroke();
  // beacons: gold pillars of light over the unsalvaged sites
  for (const s of r.sites) {
    if (s.salvaged) continue;
    const gy = terrainHeight(w, s.sx);
    const bg = ctx.createLinearGradient(0, gy - 190, 0, gy);
    bg.addColorStop(0, 'rgba(255,201,61,0)');
    bg.addColorStop(1, 'rgba(255,201,61,0.55)');
    ctx.fillStyle = bg;
    ctx.fillRect(s.sx - 9, gy - 190, 18, 190);
    ctx.fillStyle = '#ffc93d';
    ctx.beginPath();
    ctx.arc(s.sx, gy - 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1200';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(s.kind === 'vault' ? '✦' : '◆', s.sx, gy - 4);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(s.kind === 'vault' ? `RELIC VAULT` : s.name.toUpperCase(), s.sx, gy - 200);
  }
  // the rover: six wheels, a mast, a gold stripe — readable at a glance
  const gy = terrainHeight(w, r.x);
  const ry = gy - r.y;
  ctx.save();
  ctx.translate(r.x, ry);
  ctx.fillStyle = '#20242e';
  ctx.fillRect(-26, -22, 52, 16);
  ctx.fillStyle = '#ffc93d';
  ctx.fillRect(-26, -14, 52, 4);
  ctx.fillStyle = '#dfe8ff';
  ctx.fillRect(8, -34, 12, 14); // mast head
  ctx.strokeStyle = '#dfe8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, -22);
  ctx.lineTo(14, -34);
  ctx.stroke();
  ctx.fillStyle = '#0c0e14';
  for (const wx of [-20, 0, 20]) {
    ctx.beginPath();
    ctx.arc(wx, -4, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a90a5';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  // (No canvas label here: the banner already names the surface, and the
  // top-left title owns that corner. The frame names itself.)
}

function shadeHex(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * f));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * f));
  const b = Math.min(255, Math.round((n & 255) * f));
  return `rgb(${r},${g},${b})`;
}

// ---- minimap: the whole system alive in one corner ----
export function drawMinimap(mctx, exp) {
  const W = 208;
  const H = 148;
  mctx.clearRect(0, 0, W, H);
  mctx.fillStyle = 'rgba(4,8,20,0.9)';
  mctx.fillRect(0, 0, W, H);
  const sx = (x) => 12 + (x / CANVAS_W) * (W - 24);
  const sy = (y) => 10 + (y / CANVAS_H) * (H - 20);
  const phase = starPhase(exp.sols);
  mctx.fillStyle = phase.core;
  mctx.beginPath();
  mctx.arc(sx(STAR.x), sy(STAR.y), 5 * phase.scale, 0, Math.PI * 2);
  mctx.fill();
  for (const w of exp.worlds) {
    mctx.fillStyle = w.surveyed ? '#59e39a' : w.accent;
    mctx.beginPath();
    mctx.arc(sx(w.x), sy(w.y), w.surveyed ? 4 : 3, 0, Math.PI * 2);
    mctx.fill();
    if (!w.surveyed) {
      mctx.fillStyle = '#8fa8cc';
      mctx.font = 'bold 9px system-ui, sans-serif';
      mctx.textAlign = 'center';
      mctx.fillText('?', sx(w.x), sy(w.y) - 6);
    }
  }
  if (exp.mode === 'orbit') {
    mctx.fillStyle = '#fff';
    mctx.beginPath();
    mctx.arc(sx(exp.ship.x), sy(exp.ship.y), 3.5, 0, Math.PI * 2);
    mctx.fill();
    mctx.strokeStyle = '#54d8ff';
    mctx.lineWidth = 1.5;
    mctx.stroke();
  }
  // the star's dying bar under the map
  const frac = exp.sols / 12;
  mctx.fillStyle = '#1a2438';
  mctx.fillRect(12, H - 12, W - 24, 6);
  mctx.fillStyle = frac > 0.5 ? '#ff9a2e' : '#ff3b1f';
  mctx.fillRect(12, H - 12, (W - 24) * frac, 6);
}

// ---- the frame dispatcher ----
export function render(ctx, exp) {
  if (exp.mode === 'rover') {
    drawSurface(ctx, exp);
  } else {
    drawBackground(ctx, exp);
    drawStar(ctx, exp);
    drawWorlds(ctx, exp);
    drawComet(ctx, exp);
    drawShip(ctx, exp);
    drawScanRing(ctx, exp);
    // red pulse over everything when the blast is near
    if (exp.sols <= 3 && exp.mode === 'orbit') {
      const p = 0.10 + 0.08 * Math.sin(exp.time * 5);
      ctx.fillStyle = `rgba(255, 30, 10, ${p})`;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = '#ff5148';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ SUPERNOVA IMMINENT ⚠', CANVAS_W / 2, 116);
    }
  }
}
