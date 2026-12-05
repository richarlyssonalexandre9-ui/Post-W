// Character portrait (3:4, 144x192 pixels): a 3D bust rendered with the same lit
// rasterizer as the game art (raster.js), through a front orthographic camera, from the
// appearance chosen in the character creator. Parts: portrait/face.js (head and face),
// portrait/bust.js (neck, top, glasses, jewelry) and person/hair.js (hair, shared with the
// in-game sprite).

import { PEOPLE } from '../palette.js';
import { makeCanvas, hash2 } from '../pixels.js';
import { rasterize, ditherTone } from '../raster.js';
import { personColors } from '../person/body.js';
import { hairPrims } from '../person/hair.js';
import { headBlob, cranium } from './face.js';
import { bustPrims } from './bust.js';

export const PORTRAIT_W = 144;
export const PORTRAIT_H = 192;

const K = 205; // pixels per tile
const YAW = -0.16; // the camera is a little to the person's left
const PITCH = 0.07; // and a little above
const TARGET = [0, 0, -0.075]; // head-local point at the center of the picture

const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

function makeCamera() {
  const F = [Math.sin(YAW) * Math.cos(PITCH), Math.cos(YAW) * Math.cos(PITCH), Math.sin(PITCH)];
  const dir = F.map((c) => -c);
  const R = norm([dir[1], -dir[0], 0]); // dir x up
  const U = [R[1] * dir[2] - R[2] * dir[1], R[2] * dir[0] - R[0] * dir[2], R[0] * dir[1] - R[1] * dir[0]];
  const cx = PORTRAIT_W / 2;
  const cy = PORTRAIT_H / 2;
  return {
    w: PORTRAIT_W,
    h: PORTRAIT_H,
    dir,
    light: norm([0, 1, 2].map((i) => -0.75 * R[i] + 0.6 * U[i] + 0.45 * F[i])),
    origin(sx, sy, out) {
      const a = (sx - cx) / K;
      const b = (cy - sy) / K;
      for (let i = 0; i < 3; i++) out[i] = TARGET[i] + R[i] * a + U[i] * b + F[i] * 3;
    },
    project(x, y, z) {
      const v = [x - TARGET[0], y - TARGET[1], z - TARGET[2]];
      return [cx + K * dot(v, R), cy - K * dot(v, U)];
    },
  };
}
const CAMERA = makeCamera();

// Backdrop: dark bands with a soft glow behind the head, dithered.
function drawBackdrop(ctx) {
  const B = PEOPLE.backdrop;
  for (let y = 0; y < PORTRAIT_H; y++) {
    for (let x = 0; x < PORTRAIT_W; x++) {
      const glow = Math.max(0, 1 - Math.hypot(x - 58, (y - 66) * 0.9) / 90);
      const t = 1.2 + (y / PORTRAIT_H) * 2.6 - glow * 1.9;
      ctx.fillStyle = B[Math.max(0, Math.min(B.length - 1, ditherTone(t, x, y, 0.35)))];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Recent portraits by appearance (going back and forth between options is instant).
const cache = new Map();

export function renderPortrait(a) {
  const key = JSON.stringify(a, Object.keys(a).filter((k) => k !== 'name').sort());
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = draw(a);
    cache.set(key, canvas);
    if (cache.size > 12) cache.delete(cache.keys().next().value);
  }
  return canvas;
}

function draw(a) {
  const C = personColors(a);
  const H = cranium(a);
  // Fine hair strands running down from the crown.
  C.strands = (hit) => {
    const [x, y, z] = hit.p;
    const th = Math.atan2(x - H.c[0], y - H.c[1]);
    const h = hash2(Math.floor(th * 26 + Math.sin(z * 40) * 0.6), Math.floor(z * 26));
    return h > 0.8 ? 0.6 : h < 0.22 ? -0.7 : 0;
  };
  const { prim, L } = headBlob(a, C);
  const prims = [prim, ...bustPrims(a, C, L), ...hairPrims(a, C, H)];
  const art = rasterize(prims, { camera: CAMERA, edgeGap: 0.035 });
  const canvas = makeCanvas(PORTRAIT_W, PORTRAIT_H);
  const ctx = canvas.getContext('2d');
  drawBackdrop(ctx);
  ctx.drawImage(art.canvas, 0, 0);
  return canvas;
}
