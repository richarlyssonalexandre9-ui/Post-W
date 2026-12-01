// Pre-renders everything at floor level (floors, rugs, sunlight, shadows and the
// stairwell) into one canvas per map. Textures are computed in world space, so
// planks and tiles line up perfectly across tiles.

import { RAMPS, rgb } from './palette.js';
import { makeCanvas, hash2 } from './pixels.js';
import { DECALS } from '../data/objects.js';

const clampShade = (s) => (s < 0 ? 0 : s > 4 ? 4 : s);

function floorTexture(type, x, y) {
  switch (type) {
    case 'tile': {
      const fx = x * 2 - Math.floor(x * 2);
      const fy = y * 2 - Math.floor(y * 2);
      if (fx < 0.125 || fy < 0.125) return ['tileFloor', 1];
      const odd = (Math.floor(x * 2) + Math.floor(y * 2)) & 1;
      return ['tileFloor', odd ? 3 : 4];
    }
    case 'checker': {
      const odd = (Math.floor(x * 2) + Math.floor(y * 2)) & 1;
      return odd ? ['metal', 2] : ['white', 3];
    }
    case 'boards': {
      // Wide old boards running along y.
      const p = Math.floor(x * 3);
      const v = x * 3 - p;
      if (v < 0.19) return ['boards', 1];
      const L = 2.2;
      const t = (y + hash2(p, 7) * L) / L;
      if ((t - Math.floor(t)) * L < 0.07) return ['boards', 1];
      let s = 2 + (hash2(p, Math.floor(t)) > 0.55 ? 1 : 0);
      if (hash2(Math.floor(x * 32), Math.floor(y * 32)) > 0.93) s -= 1;
      return ['boards', s];
    }
    case 'wood':
    default: {
      // Planks running along x, 4 per tile, with staggered joints.
      const p = Math.floor(y * 4);
      const v = y * 4 - p;
      if (v < 0.25) return ['floorWood', 1];
      const L = 1.75;
      const t = (x + hash2(p, 3) * L) / L;
      if ((t - Math.floor(t)) * L < 0.06) return ['floorWood', 1];
      let s = 2 + (hash2(p, Math.floor(t)) > 0.6 ? 1 : 0);
      if (hash2(Math.floor(x * 32), Math.floor(y * 16)) > 0.96) s -= 1;
      return ['floorWood', s];
    }
  }
}

const DECAL_PATTERNS = {
  rugRed(u, v, w, d) {
    const edge = Math.min(u, v, w - u, d - v);
    if (edge < 0.07) return ['fabricRed', 1];
    if (edge < 0.13) return ['cream', 2];
    if (edge < 0.2) return ['fabricRed', 2];
    const k = (Math.floor(u * 5) + Math.floor(v * 5)) & 1;
    return k ? ['fabricRed', 3] : ['cream', 2];
  },
  matBlue(u, v, w, d) {
    const edge = Math.min(u, v, w - u, d - v);
    if (edge < 0.06) return ['fabricBlue', 2];
    return ['fabricBlue', 3];
  },
  doormat(u, v, w, d) {
    const edge = Math.min(u, v, w - u, d - v);
    if (edge < 0.06) return ['cardboard', 1];
    return Math.floor(v * 10) % 2 ? ['cardboard', 2] : ['cardboard', 3];
  },
  runnerGreen(u, v, w, d) {
    const edge = Math.min(u, v, w - u, d - v);
    if (edge < 0.06) return ['fabricGreen', 1];
    if (edge < 0.12) return ['cream', 1];
    return Math.floor(v * 4) % 3 === 0 ? ['fabricGreen', 3] : ['fabricGreen', 2];
  },
};

function inSunlight(world, x, y) {
  for (const p of world.sunPatches) {
    if (p.dir === 'y') {
      const t = y - p.at;
      if (t < 0 || t > 1.5) continue;
      const s = x - t * 0.45;
      if (s >= p.a && s <= p.b) return true;
    } else {
      const t = x - p.at;
      if (t < 0 || t > 1.5) continue;
      const s = y - t * 0.45;
      if (s >= p.a && s <= p.b) return true;
    }
  }
  return false;
}

function floorPixel(world, tile, x, y) {
  let [ramp, s] = floorTexture(tile.floor, x, y);

  for (const dc of world.decals) {
    const u = x - dc.x;
    const v = y - dc.y;
    if (u >= 0 && v >= 0 && u < dc.w && v < dc.d) {
      [ramp, s] = DECAL_PATTERNS[DECALS[dc.type]](u, v, dc.w, dc.d);
    }
  }

  if (inSunlight(world, x, y)) s += 1;

  // Ambient occlusion along the base of back walls.
  const fx = x - tile.i;
  const fy = y - tile.j;
  const wallW = world.tileAt(tile.i - 1, tile.j);
  const wallN = world.tileAt(tile.i, tile.j - 1);
  if ((fx < 0.09 && wallW && wallW.kind === 'wall') || (fy < 0.09 && wallN && wallN.kind === 'wall')) s -= 1;

  // Soft contact shadow around furniture (light comes from the -x side).
  for (const o of world.objects) {
    if (x > o.x0 + 0.02 && x < o.x1 + 0.1 && y > o.y0 - 0.04 && y < o.y1 + 0.05) {
      s -= 1;
      break;
    }
  }

  return RAMPS[ramp][clampShade(s)];
}

// Ray-march into a stairwell: steps going down toward +y.
function stairPixel(st, x0, y0) {
  const stepLen = (st.y1 - st.y0) / st.steps;
  const stepH = st.drop / st.steps;
  let prevK = -1;
  for (let d = 0; d < st.drop + 80; d += 0.25) {
    const x = x0 - d / 16;
    const y = y0 - d / 16;
    const z = -d;
    const depth = d > 40 ? 2 : d > 18 ? 1 : 0;
    if (x < st.x0) return RAMPS.paintCream[clampShade(1 - depth)];
    if (y < st.y0) return RAMPS.paintCream[clampShade(2 - depth)];
    const k = Math.min(st.steps - 1, Math.floor((y - st.y0) / stepLen));
    const tread = -(k + 1) * stepH;
    if (z <= tread) {
      if (prevK !== -1 && prevK !== k) return RAMPS.white[clampShade(1 - depth)];
      const nose = (y - st.y0) - k * stepLen > stepLen - 1 / 16;
      return RAMPS.floorWood[clampShade((nose ? 4 : 3) - depth)];
    }
    prevK = k;
  }
  return RAMPS.cap[0];
}

// Returns { canvas, left, top }: draw at (left - camX, top - camY).
export function renderFloorLayer(world) {
  const left = -world.h * 16;
  const W = (world.w + world.h) * 16;
  const H = (world.w + world.h) * 8;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const data = img.data;

  for (let py = 0; py < H; py++) {
    const sy = py + 0.5;
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      const x = sy / 16 + sx / 32;
      const y = sy / 16 - sx / 32;
      const tile = world.tileAt(Math.floor(x), Math.floor(y));
      if (!tile) continue;
      let hex;
      const well = tile.kind === 'stairs' && world.stairs.find((st) => st.dir === 'down' && x >= st.x0 && x < st.x1 && y >= st.y0 && y < st.y1);
      if (well) hex = stairPixel(well, x, y);
      else if (tile.kind === 'floor' || tile.kind === 'door' || tile.kind === 'stairs') hex = floorPixel(world, tile, x, y);
      else continue;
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
