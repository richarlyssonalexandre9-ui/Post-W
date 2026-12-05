// Procedural pixel-art renderer: turns 3D primitives (geom.js) into a sprite on the exact
// isometric pixel grid of the floor and walls. Every pixel casts a ray along the view
// direction and takes the nearest surface. Lighting: one directional light from the upper
// left of the screen (top faces = tone 3, +y faces = tone 2, +x faces = tone 1, curved
// surfaces in between), cast shadows inside the sprite, ordered dithering between tones,
// a 1px outline around the silhouette and dark lines where a surface passes in front of
// another.
//
// Texture callbacks: tex(face, lx, ly, lz, prim, hit) with lx, ly in tiles and lz in model
// px from the primitive's min corner. Box faces: 'top', 'left' (+y), 'right' (+x); in
// rotated models (opts.yaw) 'top', 'px', 'nx', 'py', 'ny'; other primitives: 'surf'.
// It returns null (default), a number (tone delta), a ramp, [ramp, delta], or '#rrggbb'.

import { ART } from '../config.js';
import { RAMPS, rgb } from './palette.js';
import { makeCanvas } from './pixels.js';
import { ZU, prepare, hitPrim } from './geom.js';

export { box, ell, cyl, cap, withProps, translate, swapXY, flipY, rotX, rotY, rotZ, matMul } from './geom.js';

const HW = 16 * ART; // art px per tile along x - y
const HH = 8 * ART; // art px per tile along x + y
const ZP = 16 * ART; // art px per tile of height

// Light (toward the light) and the derived tone scale: top = 1, +y = 0.5, +x = 0.
export const LIGHT = norm([-0.3, 0.5, 1]);
const KL = 1 / LIGHT[2];
const VIEW = norm([1, 1, 1]);
const HALF = norm([LIGHT[0] + VIEW[0], LIGHT[1] + VIEW[1], LIGHT[2] + VIEW[2]]);
const SHADOW = 0.45; // light kept in cast shadows
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const FALLBACK_OUTLINE = '#120e15';

export const rampOf = (r) => (Array.isArray(r) ? r : RAMPS[r]);

function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

// Continuous tone -> integer tone, dithering only close to the middle between two tones.
export function ditherTone(t, px, py, width = 0.2) {
  const b = Math.floor(t);
  const f = t - b;
  if (f <= 0.5 - width) return b;
  if (f >= 0.5 + width) return b + 1;
  return (f - (0.5 - width)) / (2 * width) > BAYER[(py & 3) * 4 + (px & 3)] ? b + 1 : b;
}

// Tone (1..~3.3) for a unit normal n given the light (both in the same space).
export function lightTone(n, L = LIGHT, lit = 1) {
  const d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
  return 1 + 2 * KL * Math.max(0, d) * lit;
}

const FACES_WORLD = ['right', 'nx', 'left', 'ny', 'top', 'bottom'];
const FACES_MODEL = ['px', 'nx', 'py', 'ny', 'top', 'bottom'];

function resolveTex(p, face, lx, ly, lz, hit) {
  let ramp = p.mat;
  let delta = 0;
  if (p.tex) {
    const r = p.tex(face, lx, ly, lz, p, hit);
    if (r != null) {
      if (typeof r === 'number') delta = r;
      else if (typeof r === 'string') {
        if (r.charCodeAt(0) === 35) return { ramp: null, delta: 0, hex: r };
        ramp = r;
      } else {
        ramp = r[0];
        delta = r[1] || 0;
      }
    }
  }
  const rr = rampOf(ramp);
  if (!rr) throw new Error('Unknown color ramp: ' + ramp);
  return { ramp: rr, delta, hex: null };
}

// Returns { canvas, left, top, w, h, mask }: draw the canvas at (screenX + left,
// screenY + top), where (screenX, screenY) is the screen position of the world origin.
// opts: yaw (rotate the model around the vertical axis through its origin), outline
// (default true), edges (inner lines, default true), shadows (default true),
// highlight (top front edges of plain boxes, default true), camera (an orthographic camera
// { w, h, dir, light, origin(sx, sy, out), project(x, y, z) } in metric model space, used
// by the portrait instead of the isometric view), zmap (also return the height
// of the visible surface per pixel, in model px).
export function rasterize(prims, opts = {}) {
  const outline = opts.outline !== false;
  const edges = opts.edges !== false;
  const shadows = opts.shadows !== false;
  const highlight = opts.highlight !== false;
  const rotated = typeof opts.yaw === 'number';
  const c = rotated ? Math.cos(opts.yaw) : 1;
  const s = rotated ? Math.sin(opts.yaw) : 0;
  const faceNames = rotated ? FACES_MODEL : FACES_WORLD;
  // World -> model (rotate by -yaw).
  const toModel = (v) => [c * v[0] + s * v[1], -s * v[0] + c * v[1], v[2]];
  const cam = opts.camera || null;
  const L = cam ? cam.light : toModel(LIGHT);
  const H = cam ? norm([L[0] - cam.dir[0], L[1] - cam.dir[1], L[2] - cam.dir[2]]) : toModel(HALF);
  const Q = prims.map(prepare);
  const pad = outline ? 1 : 0;

  // Screen bounds of each primitive (art px), from its model-space box corners.
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, zTop = 0;
  for (const q of Q) {
    q.sx0 = Infinity; q.sx1 = -Infinity; q.sy0 = Infinity; q.sy1 = -Infinity;
    if (cam) {
      for (const x of [q.lo[0], q.hi[0]]) for (const y of [q.lo[1], q.hi[1]]) for (const z of [q.lo[2], q.hi[2]]) {
        const [sx, sy] = cam.project(x, y, z);
        q.sx0 = Math.min(q.sx0, sx); q.sx1 = Math.max(q.sx1, sx);
        q.sy0 = Math.min(q.sy0, sy); q.sy1 = Math.max(q.sy1, sy);
      }
      continue;
    }
    for (const x of [q.lo[0], q.hi[0]]) {
      for (const y of [q.lo[1], q.hi[1]]) {
        const wx = c * x - s * y;
        const wy = s * x + c * y;
        for (const z of [q.lo[2], q.hi[2]]) {
          const sx = (wx - wy) * HW;
          const sy = (wx + wy) * HH - z * ZP;
          if (sx < q.sx0) q.sx0 = sx;
          if (sx > q.sx1) q.sx1 = sx;
          if (sy < q.sy0) q.sy0 = sy;
          if (sy > q.sy1) q.sy1 = sy;
        }
      }
    }
    minX = Math.min(minX, q.sx0); maxX = Math.max(maxX, q.sx1);
    minY = Math.min(minY, q.sy0); maxY = Math.max(maxY, q.sy1);
    zTop = Math.max(zTop, q.hi[2]);
  }
  const left = cam ? 0 : Math.floor(minX) - pad;
  const top = cam ? 0 : Math.floor(minY) - pad;
  const W = cam ? cam.w : Math.max(1, Math.ceil(maxX) + pad - left);
  const Hh = cam ? cam.h : Math.max(1, Math.ceil(maxY) + pad - top);
  const N = W * Hh;

  const color = new Array(N).fill(null); // final hex per pixel
  const rampAt = new Array(N).fill(null);
  const tone = new Float32Array(N);
  const owner = new Int16Array(N).fill(-1);
  const faceAt = new Int8Array(N).fill(-1);
  const depth = new Float32Array(N);
  const zmap = opts.zmap ? new Float32Array(N) : null;
  const glass = new Array(N).fill(null); // [hex, alpha]

  const t0 = zTop + 0.5;
  const o = [0, 0, 0];
  const d = [0, 0, 0];
  const n = [0, 0, 0];
  const nb = [0, 0, 0];
  const dW = cam ? cam.dir : toModel([-1, -1, -1]);
  d[0] = dW[0]; d[1] = dW[1]; d[2] = dW[2];

  for (let py = 0; py < Hh; py++) {
    const sy = top + py + 0.5;
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      const A = (sy / HH + sx / HW) / 2;
      const B = (sy / HH - sx / HW) / 2;
      // Ray from above everything, going away from the camera.
      if (cam) cam.origin(sx, sy, o);
      else {
        const wx = A + t0, wy = B + t0;
        o[0] = c * wx + s * wy; o[1] = -s * wx + c * wy; o[2] = t0;
      }
      let bestS = Infinity, best = -1, bestFace = -1;
      let glassS = Infinity, gBest = -1;
      for (let i = 0; i < Q.length; i++) {
        const q = Q[i];
        if (sx < q.sx0 - 1 || sx > q.sx1 + 1 || sy < q.sy0 - 1 || sy > q.sy1 + 1) continue;
        const hs = hitPrim(q, o, d, nb);
        if (hs < 0) continue;
        if (q.p.alpha < 1) {
          if (hs < glassS) { glassS = hs; gBest = i; }
        } else if (hs < bestS) {
          bestS = hs; best = i; bestFace = q.lastFace;
          n[0] = nb[0]; n[1] = nb[1]; n[2] = nb[2];
        }
      }
      const k = py * W + px;
      if (best >= 0) {
        const q = Q[best];
        const P = [o[0] + bestS * d[0], o[1] + bestS * d[1], o[2] + bestS * d[2]];
        const nn = norm(n);
        const sh = shade(q, P, nn, bestFace, px, py);
        if (sh.hex) color[k] = sh.hex;
        rampAt[k] = sh.ramp;
        tone[k] = sh.tone;
        owner[k] = best;
        faceAt[k] = q.kind === 'box' && !q.bev ? bestFace : -1;
        depth[k] = cam ? -bestS : A + B + 3 * t0 - 3 * bestS;
        if (zmap) zmap[k] = P[2] * ZU;
      }
      if (gBest >= 0 && glassS < bestS) {
        const q = Q[gBest];
        hitPrim(q, o, d, nb);
        const P = [o[0] + glassS * d[0], o[1] + glassS * d[1], o[2] + glassS * d[2]];
        const sh = shade(q, P, norm(nb), q.lastFace, px, py, false);
        const hex = sh.hex || sh.ramp[clampTone(ditherTone(sh.tone, px, py))];
        glass[k] = [hex, q.p.alpha, sh.ramp];
      }
    }
  }

  function shade(q, P, nn, face, px, py, castShadows = shadows) {
    const p = q.p;
    let lx, ly, lz, fname;
    if (q.kind === 'box') {
      const R = q.R;
      const rx = P[0] - q.c[0], ry = P[1] - q.c[1], rz = P[2] - q.c[2];
      lx = R[0][0] * rx + R[1][0] * ry + R[2][0] * rz + q.h[0];
      ly = R[0][1] * rx + R[1][1] * ry + R[2][1] * rz + q.h[1];
      lz = (R[0][2] * rx + R[1][2] * ry + R[2][2] * rz + q.h[2]) * ZU;
      fname = faceNames[face];
    } else {
      lx = P[0] - q.lo[0];
      ly = P[1] - q.lo[1];
      lz = (P[2] - q.lo[2]) * ZU;
      fname = 'surf';
    }
    const r = resolveTex(p, fname, lx, ly, lz, { n: nn, p: P });
    if (r.hex) return { hex: r.hex, ramp: null, tone: 0 };
    let t;
    if (p.emit != null) t = p.emit + r.delta;
    else {
      let lit = 1;
      if (castShadows && p.recv !== false) {
        const so = [P[0] + nn[0] * 0.004, P[1] + nn[1] * 0.004, P[2] + nn[2] * 0.004];
        for (let i = 0; i < Q.length; i++) {
          const qq = Q[i];
          if (qq.p.cast === false || qq.p.alpha < 1) continue;
          if (hitPrim(qq, so, L, nb, 1e-4) > 0) { lit = SHADOW; break; }
        }
      }
      t = lightTone(nn, L, lit) + r.delta;
      if (p.shine) {
        const sp = Math.max(0, nn[0] * H[0] + nn[1] * H[1] + nn[2] * H[2]);
        if (lit === 1 && Math.pow(sp, 10 + 30 * p.shine) > 0.55) t += 1.5;
      }
    }
    return { hex: null, ramp: r.ramp, tone: t };
  }

  // Integer tones (with dithering), then the front-edge highlight of plain boxes.
  const ti = new Int8Array(N);
  for (let k = 0; k < N; k++) {
    if (owner[k] < 0 || color[k]) continue;
    ti[k] = clampTone(ditherTone(tone[k], k % W, (k / W) | 0));
  }
  if (highlight) {
    for (let k = 0; k < N - W; k++) {
      const kb = k + W;
      if (faceAt[k] === 4 && owner[kb] === owner[k] && faceAt[kb] >= 0 && faceAt[kb] !== 4 && !color[k]) ti[k] = Math.min(4, ti[k] + 1);
    }
  }
  // Inner lines: a pixel right behind a nearer, different surface gets its darkest tone.
  if (edges) {
    const gap = opts.edgeGap ?? 0.22;
    const line = new Uint8Array(N);
    for (let py = 0; py < Hh; py++) {
      for (let px = 0; px < W; px++) {
        const k = py * W + px;
        const ow = owner[k];
        if (ow < 0 || Q[ow].p.edge === false) continue;
        for (const nk of [px > 0 ? k - 1 : -1, px < W - 1 ? k + 1 : -1, py > 0 ? k - W : -1, py < Hh - 1 ? k + W : -1]) {
          if (nk < 0 || owner[nk] < 0 || owner[nk] === ow) continue;
          if (depth[nk] - depth[k] > gap && Q[owner[nk]].p.edge !== false) { line[k] = 1; break; }
        }
      }
    }
    for (let k = 0; k < N; k++) if (line[k] && !color[k]) ti[k] = 0;
  }
  for (let k = 0; k < N; k++) {
    if (owner[k] >= 0 && !color[k]) color[k] = rampAt[k][ti[k]];
  }

  // Outer 1px outline in the darkest shade of the neighbouring material.
  const outlineHex = new Array(N).fill(null);
  if (outline) {
    for (let py = 0; py < Hh; py++) {
      for (let px = 0; px < W; px++) {
        const k = py * W + px;
        if (color[k] || glass[k]) continue;
        for (const nk of [py < Hh - 1 ? k + W : -1, px > 0 ? k - 1 : -1, px < W - 1 ? k + 1 : -1, py > 0 ? k - W : -1]) {
          if (nk < 0) continue;
          if (color[nk]) { outlineHex[k] = rampAt[nk] ? rampAt[nk][0] : FALLBACK_OUTLINE; break; }
          if (glass[nk]) { outlineHex[k] = glass[nk][2] ? glass[nk][2][0] : FALLBACK_OUTLINE; break; }
        }
      }
    }
  }

  const canvas = makeCanvas(W, Hh);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, Hh);
  const data = img.data;
  const mask = new Uint8Array(N); // 1 where the sprite has a visible pixel (picking, x-ray)
  for (let k = 0; k < N; k++) {
    const ofs = k * 4;
    if (color[k] || glass[k] || outlineHex[k]) mask[k] = 1;
    if (color[k]) {
      let [r, g, b] = rgb(color[k]);
      if (glass[k]) {
        const [gr, gg, gb] = rgb(glass[k][0]);
        const a = glass[k][1];
        r = r * (1 - a) + gr * a;
        g = g * (1 - a) + gg * a;
        b = b * (1 - a) + gb * a;
      }
      data[ofs] = r; data[ofs + 1] = g; data[ofs + 2] = b; data[ofs + 3] = 255;
    } else if (glass[k]) {
      const [r, g, b] = rgb(glass[k][0]);
      data[ofs] = r; data[ofs + 1] = g; data[ofs + 2] = b; data[ofs + 3] = Math.round(glass[k][1] * 255);
    } else if (outlineHex[k]) {
      const [r, g, b] = rgb(outlineHex[k]);
      data[ofs] = r; data[ofs + 1] = g; data[ofs + 2] = b; data[ofs + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left, top, w: W, h: Hh, mask, zmap };
}

const clampTone = (t) => (t < 0 ? 0 : t > 4 ? 4 : t);

// True if the sprite has a visible pixel at sprite-local (px, py).
export function spriteHit(sprite, px, py) {
  px = Math.floor(px);
  py = Math.floor(py);
  if (px < 0 || py < 0 || px >= sprite.w || py >= sprite.h) return false;
  return sprite.mask[py * sprite.w + px] === 1;
}
