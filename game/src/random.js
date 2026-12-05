// Seeded random: one small deterministic generator, used for planet
// textures, site scatter and the comet, so a shot with seed=1 always
// renders the same frame. No Math.random anywhere in the game.

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A tiny value-noise field: smooth blobs from a seeded grid, used to bake
// planet surfaces. range() returns 0..1 at any (x, y) in grid units.
export function makeNoise(seed) {
  const rand = mulberry32(seed);
  const size = 64;
  const grid = new Float32Array((size + 1) * (size + 1));
  for (let i = 0; i < grid.length; i++) grid[i] = rand();
  function at(ix, iy) {
    const x = ((ix % size) + size) % size;
    const y = ((iy % size) + size) % size;
    return grid[y * (size + 1) + x];
  }
  function smooth(t) {
    return t * t * (3 - 2 * t);
  }
  return function noise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = smooth(x - ix);
    const fy = smooth(y - iy);
    const a = at(ix, iy);
    const b = at(ix + 1, iy);
    const c = at(ix, iy + 1);
    const d = at(ix + 1, iy + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

// ---- helpers built on the seeded generator ----

// Pick n distinct items from an array with a seeded rand.
export function pickN(rand, arr, n) {
  const copy = arr.slice();
  const out = [];
  while (copy.length && out.length < n) {
    out.push(copy.splice(Math.floor(rand() * copy.length), 1)[0]);
  }
  return out;
}

// A point on a ring around (cx, cy) at radius r, seeded angle.
export function ringPoint(rand, cx, cy, r) {
  const a = rand() * Math.PI * 2;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a };
}

// Fractal brownian motion: three octaves of value noise, 0..1.
export function fbm(noise, x, y) {
  let v = 0;
  let amp = 0.55;
  let freq = 1;
  for (let o = 0; o < 3; o++) {
    v += noise(x * freq, y * freq) * amp;
    amp *= 0.5;
    freq *= 2.1;
  }
  return Math.min(1, Math.max(0, v));
}
