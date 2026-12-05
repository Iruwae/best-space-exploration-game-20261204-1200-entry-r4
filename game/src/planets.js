// Planet textures, baked once at load from seeded noise, then drawn as
// shaded disks. A planet that reads as a place in one frame: continents
// or bands, an ice cap or a ring, a terminator shadow, an atmosphere glow.

import { hashSeed, makeNoise, fbm } from './random.js';

const cache = new Map();

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

// Bake one world's surface into an offscreen canvas, diameter px.
export function bakePlanet(world, px) {
  const key = `${world.id}:${px}`;
  if (cache.has(key)) return cache.get(key);
  const cv = document.createElement('canvas');
  cv.width = px;
  cv.height = px;
  const ctx = cv.getContext('2d');
  const seed = hashSeed(world.id);
  const noise = makeNoise(seed);
  const cx = px / 2;
  const cy = px / 2;
  const R = px / 2;
  const img = ctx.createImageData(px, px);
  const data = img.data;
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const dx = (x - cx) / R;
      const dy = (y - cy) / R;
      const d2 = dx * dx + dy * dy;
      if (d2 > 1) continue;
      const i = (y * px + x) * 4;
      // latitude for caps and bands; longitude wraps through noise
      const lat = dy;
      const lon = Math.atan2(dy, dx);
      let v;
      if (world.kind === 'gas giant') {
        // horizontal bands, wavy
        v = fbm(noise, lon * 1.2 + 7, lat * 9 + fbm(noise, lon * 2, lat * 3) * 1.5);
      } else {
        v = fbm(noise, (lon + Math.PI) * 1.6, lat * 3.2);
      }
      // ice caps near the poles for cold kinds
      let col = world.base;
      let f = 0.55 + v * 0.9;
      if ((world.kind === 'ice' || world.kind === 'ocean') && Math.abs(lat) > 0.72) {
        col = world.light;
        f = 1.05;
      } else if (v > 0.72) {
        col = world.light;
        f = 1.0;
      } else if (v < 0.3) {
        col = world.dark;
        f = 0.75;
      }
      // craters for cratered / basalt kinds: dark pits where noise spikes
      if ((world.kind === 'cratered' || world.kind === 'basalt') && v > 0.86) {
        col = world.dark;
        f = 0.5;
      }
      // terminator: light from the star side (upper right), dark lower left
      const light = 0.55 + 0.45 * Math.max(0, (dx * 0.6 + dy * -0.6 + 0.4));
      const c = shade(col, f * light);
      const m = c.match(/rgb\((\d+),(\d+),(\d+)\)/);
      data[i] = +m[1];
      data[i + 1] = +m[2];
      data[i + 2] = +m[3];
      data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  // soften the disk edge into an atmosphere rim
  ctx.globalCompositeOperation = 'destination-in';
  const grad = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R);
  grad.addColorStop(0, 'rgba(0,0,0,1)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, px, px);
  ctx.globalCompositeOperation = 'source-over';
  cache.set(key, cv);
  return cv;
}

// ---- drawing a baked planet: disk + glow + ring + moons ----

export function drawPlanet(ctx, world, time) {
  const tex = bakePlanet(world, 256);
  const px = world.r * 2;
  // atmosphere glow, in the world's accent colour
  const glow = ctx.createRadialGradient(world.x, world.y, world.r * 0.7, world.x, world.y, world.r * 1.45);
  glow.addColorStop(0, world.accent + '44');
  glow.addColorStop(1, world.accent + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(world.x, world.y, world.r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  // ring for the gas giant, tilted, drawn behind and in front
  if (world.hasRing) {
    ctx.save();
    ctx.translate(world.x, world.y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = 'rgba(232, 182, 76, 0.55)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, world.r * 1.7, world.r * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(242, 212, 146, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, world.r * 1.95, world.r * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.drawImage(tex, world.x - world.r, world.y - world.r, px, px);
  // moons: small dots on slow orbits
  for (let m = 0; m < world.moons; m++) {
    const a = time * 0.12 * (m + 1) + m * 2.1;
    const mx = world.x + Math.cos(a) * (world.r + 16 + m * 8);
    const my = world.y + Math.sin(a) * (world.r + 16 + m * 8) * 0.7;
    ctx.fillStyle = '#cfd8ea';
    ctx.beginPath();
    ctx.arc(mx, my, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The gravity ring: a dashed gold circle the slingshot reads. Pulsing
// dashes make it visible even at thumbnail size.
export function drawGravityRing(ctx, world, time) {
  const pulse = 0.5 + 0.3 * Math.sin(time * 2 + world.x * 0.01);
  ctx.save();
  ctx.strokeStyle = `rgba(255, 201, 61, ${0.55 + pulse * 0.3})`;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 10]);
  ctx.lineDashOffset = -time * 22;
  ctx.beginPath();
  ctx.arc(world.x, world.y, world.ring, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
