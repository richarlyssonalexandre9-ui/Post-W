// Pre-renders everything at floor level (floors, rugs, window light, shadows and the
// stairwell) into one canvas per map. Textures are computed in world space, so planks and
// tiles line up across tiles. Lighting: the floor is a lit top face (tone 3); furniture
// and walls darken it with soft contact shadows and short cast shadows.

import { ART } from '../config.js';
import { RAMPS, rgb } from './palette.js';
import { makeCanvas, hash2 } from './pixels.js';
import { DECALS } from '../data/objects.js';
import { ditherTone, LIGHT } from './raster.js';
import { prepare } from './geom.js';

const HW = 16 * ART;
const HH = 8 * ART;
const fr = (v) => v - Math.floor(v);
const LINE = 0.036; // ~1 art px, in tiles

// --- Floor materials: [ramp, tone delta] relative to the lit floor tone (3). ------------

function wood(x, y) {
  // Planks along x, 5 per tile, staggered joints, grain and the odd knot.
  const pv = y * 5;
  const p = Math.floor(pv);
  const v = fr(pv);
  if (v < LINE * 5) return ['floorWood', -1.7];
  const L = 1.3 + hash2(p, 11) * 1.1;
  const t = (x + hash2(p, 3) * 3) / L;
  const seg = Math.floor(t);
  if (fr(t) * L < LINE) return ['floorWood', -1.5];
  let d = (hash2(p, seg) - 0.5) * 0.7;
  if (v < LINE * 5 + 0.12) d += 0.35; // bevel catching the light
  const g = hash2(Math.floor(x * 7 + hash2(p, seg + 7) * 9), p * 4 + Math.floor(v * 3));
  if (g > 0.86) d -= 0.45;
  else if (g < 0.06) d += 0.3;
  const kx = fr(x * 1.7 + hash2(p, seg) * 5);
  if (hash2(p, seg + 31) > 0.7 && Math.abs(kx - 0.5) < 0.03 && Math.abs(v - 0.55) < 0.22) d -= 0.9;
  return ['floorWood', d];
}

function boards(x, y) {
  // Old wide boards along y, worn, with nail heads.
  const pv = x * 3;
  const p = Math.floor(pv);
  const v = fr(pv);
  if (v < LINE * 3) return ['boards', -1.7];
  const L = 2.2;
  const t = (y + hash2(p, 7) * L) / L;
  const seg = Math.floor(t);
  const u = fr(t) * L;
  if (u < LINE) return ['boards', -1.5];
  if ((u < 0.09 || u > L - 0.07) && Math.abs(v - 0.3) < 0.05) return ['metal', 0.4]; // nails
  let d = (hash2(p, seg) - 0.5) * 0.8;
  const n = hash2(Math.floor(y * 12), p * 5 + Math.floor(v * 4));
  if (n > 0.8) d -= 0.5;
  if (hash2(Math.floor(x * 5), Math.floor(y * 3)) > 0.93) d -= 0.6; // stains
  return ['boards', d];
}

function tiles(x, y, size) {
  const fx = fr(x / size);
  const fy = fr(y / size);
  const g = LINE / size;
  if (fx < g || fy < g) return null; // grout
  return { fx, fy, cell: [Math.floor(x / size), Math.floor(y / size)], g };
}

function bathTile(x, y) {
  const t = tiles(x, y, 0.5);
  if (!t) return ['tileFloor', -1.4];
  let d = 0.6 + (hash2(t.cell[0], t.cell[1]) - 0.5) * 0.25;
  if (t.fx < t.g * 3 || t.fy < t.g * 3) d += 0.5; // bevel
  return ['tileFloor', d];
}

function checker(x, y) {
  const t = tiles(x, y, 0.5);
  if (!t) return ['metal', -0.6];
  const dark = (t.cell[0] + t.cell[1]) & 1;
  const bevel = t.fx < t.g * 3 || t.fy < t.g * 3 ? 0.45 : 0;
  return dark ? ['metal', -0.7 + bevel] : ['white', 0.1 + bevel];
}

const MATERIALS = { wood, boards, tile: bathTile, checker };

// --- Rugs and mats: u, v from the rug corner, w x d its size (tiles). -------------------

const DECAL_PATTERNS = {
  rugRed(u, v, w, d) {
    const e = Math.min(u, v, w - u, d - v);
    if (e < 0.05) return ['cream', ((Math.floor((u + v) * 40) & 1) ? 0 : -0.6)]; // fringe-like edge
    if (e < 0.1) return ['fabricRed', -0.8];
    if (e < 0.16) return ['cream', Math.floor((u + v) * 14) % 3 === 0 ? -0.5 : 0];
    if (e < 0.2) return ['fabricRed', -0.6];
    // Field: medallion and lattice.
    const cu = (u - w / 2) / (w / 2);
    const cv = (v - d / 2) / (d / 2);
    const m = Math.abs(cu) + Math.abs(cv);
    if (m < 0.35) return m < 0.18 ? ['cream', 0.2] : ['fabricBlue', 0];
    if (Math.abs(m - 0.5) < 0.04) return ['cream', -0.3];
    const a = fr(u * 4 + v * 4);
    const b = fr(u * 4 - v * 4);
    if (Math.min(a, b) < 0.07) return ['cream', -0.4];
    return ['fabricRed', 0.1];
  },
  matBlue(u, v, w, d) {
    const e = Math.min(u, v, w - u, d - v);
    const fluff = hash2(Math.floor(u * 50), Math.floor(v * 50)) > 0.6 ? 0.3 : -0.1;
    if (e < 0.04) return ['fabricBlue', -0.6];
    return ['fabricBlue', 0.3 + fluff];
  },
  doormat(u, v, w, d) {
    const e = Math.min(u, v, w - u, d - v);
    if (e < 0.05) return ['woodDark', 0];
    const coir = hash2(Math.floor(u * 40), Math.floor(v * 40)) > 0.55 ? 0.3 : -0.2;
    return ['cardboard', (Math.floor(v * 12) % 2 ? -0.2 : 0.2) + coir];
  },
  runnerGreen(u, v, w, d) {
    const e = Math.min(u, v, w - u, d - v);
    if (e < 0.04) return ['fabricGreen', -1];
    if (e < 0.1) return ['cream', -0.2];
    if (e < 0.14) return ['fabricGreen', -0.6];
    const k = fr(v * 2.2);
    const c = Math.abs(u - w / 2) / (w / 2 - 0.14);
    if (Math.abs(k - 0.5) + c * 0.5 < 0.18) return ['cream', 0];
    return ['fabricGreen', Math.floor(v * 16) % 4 === 0 ? -0.3 : 0.15];
  },
};

// --- Shadows -----------------------------------------------------------------------------

// Blockers: footprint rect + height range (tiles), bucketed per tile.
function blockers(world, objectPrims) {
  const list = [];
  for (const wl of world.walls) {
    if (wl.z0 > 0) continue;
    list.push({ x0: wl.x0, y0: wl.y0, x1: wl.x1, y1: wl.y1, zl: 0, zh: 3, wall: true });
  }
  for (const o of world.objects) {
    for (const p of objectPrims(o)) {
      if (p.alpha < 1) continue;
      const q = prepare(p, 0);
      list.push({ x0: q.lo[0], y0: q.lo[1], x1: q.hi[0], y1: q.hi[1], zl: Math.max(0, q.lo[2]), zh: q.hi[2] });
    }
  }
  const reach = 0.7;
  const buckets = new Map();
  for (const b of list) {
    for (let j = Math.floor(b.y0 - reach); j <= Math.floor(b.y1 + reach); j++) {
      for (let i = Math.floor(b.x0 - reach); i <= Math.floor(b.x1 + reach); i++) {
        const k = j * 1000 + i;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(b);
      }
    }
  }
  return (x, y) => buckets.get(Math.floor(y) * 1000 + Math.floor(x)) || [];
}

const rectDist = (b, x, y) => Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1));
const sstep = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const SX = LIGHT[0] / LIGHT[2];
const SY = LIGHT[1] / LIGHT[2];

// How much (0..1) the floor point is shaded by nearby things.
function shadowAt(list, x, y) {
  let s = 0;
  for (const b of list) {
    const zc = (b.zl + Math.min(b.zh, 2)) / 2;
    if (b.zl < 0.08) {
      // Contact shadow around the base.
      const R = b.wall ? 0.2 : 0.1 + 0.12 * Math.min(1, b.zh);
      s = Math.max(s, (b.wall ? 0.55 : 0.7) * sstep(1 - rectDist(b, x, y) / R));
    } else {
      // Raised parts (table tops, beds): a soft patch underneath.
      const R = 0.05 + 0.25 * b.zl;
      s = Math.max(s, 0.5 * (1 - Math.min(1, b.zl / 1.6)) * sstep(1 - rectDist(b, x, y) / R));
    }
    // Short cast shadow, away from the light.
    const k = b.wall ? 0.22 : 0.4;
    const d = rectDist(b, x + SX * zc * k, y + SY * zc * k);
    s = Math.max(s, (b.wall ? 0.35 : 0.5) * sstep(1 - d / 0.08));
  }
  return s;
}

// Window light: a soft patch on the floor in front of windows.
function sunAt(world, x, y) {
  let best = 0;
  for (const p of world.sunPatches) {
    const t = p.dir === 'y' ? y - p.at : x - p.at;
    if (t < 0 || t > 1.4) continue;
    const s = (p.dir === 'y' ? x : y) - t * 0.35;
    const m = Math.min(s - p.a, p.b - s);
    if (m < 0) continue;
    best = Math.max(best, (1 - t / 1.4) * sstep(m / 0.08));
  }
  return best;
}

// --- Stairwell ---------------------------------------------------------------------------

// Ray-march into a stairwell: steps going down toward +y.
function stairPixel(st, x0, y0) {
  const stepLen = (st.y1 - st.y0) / st.steps;
  const stepH = st.drop / st.steps;
  let prevK = -1;
  for (let d = 0; d < st.drop + 80; d += 0.125) {
    const x = x0 - d / 16;
    const y = y0 - d / 16;
    const z = -d;
    const dark = d / 40;
    if (x < st.x0) return ['paintCream', 0.2 - dark * 1.3];
    if (y < st.y0) return ['paintCream', 1 - dark * 1.3];
    const k = Math.min(st.steps - 1, Math.floor((y - st.y0) / stepLen));
    const tread = -(k + 1) * stepH;
    if (z <= tread) {
      if (prevK !== -1 && prevK !== k) return ['white', -0.2 - dark]; // riser
      const nose = (y - st.y0) - k * stepLen > stepLen - 0.05;
      return ['floorWood', (nose ? 0.8 : 0) - dark];
    }
    prevK = k;
  }
  return ['cap', -2];
}

// Returns { canvas, left, top }: draw at (left - camX, top - camY).
export function renderFloorLayer(world, objectPrims) {
  const left = -world.h * HW;
  const W = (world.w + world.h) * HW;
  const H = (world.w + world.h) * HH;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;
  const near = blockers(world, objectPrims);

  for (let py = 0; py < H; py++) {
    const sy = py + 0.5;
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      const x = (sy / HH + sx / HW) / 2;
      const y = (sy / HH - sx / HW) / 2;
      const tile = world.regionTile(x, y);
      if (!tile || tile.kind === 'void') continue;
      let ramp;
      let tone;
      const well = tile.kind === 'stairs' && world.stairs.find((st) => st.dir === 'down' && x >= st.x0 && x < st.x1 && y >= st.y0 && y < st.y1);
      if (well) {
        const [r, dlt] = stairPixel(well, x, y);
        ramp = r;
        tone = 3 + dlt;
      } else {
        let [r, dlt] = (MATERIALS[tile.floor] || wood)(x, y);
        for (const dc of world.decals) {
          const u = x - dc.x;
          const v = y - dc.y;
          if (u >= 0 && v >= 0 && u < dc.w && v < dc.d) [r, dlt] = DECAL_PATTERNS[DECALS[dc.type]](u, v, dc.w, dc.d);
        }
        ramp = r;
        tone = 3 + dlt - 1.5 * shadowAt(near(x, y), x, y) + 0.9 * sunAt(world, x, y);
      }
      const t = ditherTone(tone, px, py);
      const hex = RAMPS[ramp][t < 0 ? 0 : t > 4 ? 4 : t];
      const [r, g, b] = rgb(hex);
      const o = (py * W + px) * 4;
      data[o] = r;
      data[o + 1] = g;
      data[o + 2] = b;
      data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left, top: 0 };
}
