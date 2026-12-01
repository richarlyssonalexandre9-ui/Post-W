// Tiny isometric "box rasterizer": turns a list of 3D boxes into a pixel-art sprite.
// Each screen pixel casts a ray along the iso view direction and takes the nearest
// box surface. This keeps every procedural sprite on the exact same projection and
// pixel grid as the floor and walls.
//
// Box coordinates: x, y in tiles; z in pixels (up). Faces visible from the camera:
//   top, left (+y face), right (+x face).
// A box can have a `tex(face, lx, ly, lz, box)` callback (local coords from the box min
// corner) that returns: null (default), a number (shade delta), a ramp name, a
// [ramp, delta] pair, or a literal '#rrggbb' color.

import { RAMPS, rgb } from './palette.js';
import { makeCanvas } from './pixels.js';

const TOP = 0;
const LEFT = 1;
const RIGHT = 2;
const FACE_NAMES = ['top', 'left', 'right'];
const BASE_SHADE = [3, 2, 1];
const FALLBACK_OUTLINE = '#120e15';

export function box(x0, y0, z0, x1, y1, z1, mat, tex = null, alpha = 1) {
  return { x0, y0, z0, x1, y1, z1, mat, tex, alpha };
}

export function translate(boxes, dx, dy, dz = 0) {
  return boxes.map((b) => ({ ...b, x0: b.x0 + dx, x1: b.x1 + dx, y0: b.y0 + dy, y1: b.y1 + dy, z0: b.z0 + dz, z1: b.z1 + dz }));
}

// Mirror across the x = y diagonal: a model authored with its front facing +y
// ends up facing +x. Texture callbacks still receive authoring-frame faces/coords.
export function swapXY(b) {
  const tex = b.tex
    ? (face, lx, ly, lz, bb) => b.tex(face === 'left' ? 'right' : face === 'right' ? 'left' : face, ly, lx, lz, bb)
    : null;
  return { ...b, x0: b.y0, x1: b.y1, y0: b.x0, y1: b.x1, tex };
}

function resolve(b, face, lx, ly, lz) {
  let ramp = b.mat;
  let sh = BASE_SHADE[face];
  if (b.tex) {
    const r = b.tex(FACE_NAMES[face], lx, ly, lz, b);
    if (r != null) {
      if (typeof r === 'number') sh += r;
      else if (typeof r === 'string') {
        if (r.charCodeAt(0) === 35) return { ramp: null, sh: 0, hex: r };
        ramp = r;
      } else {
        ramp = r[0];
        sh += r[1] || 0;
      }
    }
  }
  const rr = RAMPS[ramp];
  if (!rr) throw new Error('Unknown color ramp: ' + ramp);
  sh = sh < 0 ? 0 : sh > 4 ? 4 : sh;
  return { ramp, sh, hex: rr[sh] };
}

// Returns { canvas, left, top, w, h }: draw the canvas at (screenX + left, screenY + top),
// where (screenX, screenY) is the screen position of the world origin of the boxes.
export function rasterize(boxes, opts = {}) {
  const outline = opts.outline !== false;
  const highlight = opts.highlight !== false;
  const pad = outline ? 1 : 0;

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const b of boxes) {
    minX = Math.min(minX, (b.x0 - b.y1) * 16);
    maxX = Math.max(maxX, (b.x1 - b.y0) * 16);
    minY = Math.min(minY, (b.x0 + b.y0) * 8 - b.z1);
    maxY = Math.max(maxY, (b.x1 + b.y1) * 8 - b.z0);
  }
  const left = Math.floor(minX) - pad;
  const top = Math.floor(minY) - pad;
  const W = Math.ceil(maxX) + pad - left;
  const H = Math.ceil(maxY) + pad - top;
  const N = W * H;

  const ramp = new Array(N).fill(null);
  const shade = new Int8Array(N);
  const face = new Int8Array(N).fill(-1);
  const owner = new Int16Array(N).fill(-1);
  const hex = new Array(N).fill(null);
  const glassHex = new Array(N).fill(null);
  const glassRamp = new Array(N).fill(null);
  const glassAlpha = new Float32Array(N);

  for (let py = 0; py < H; py++) {
    const sy = top + py + 0.5;
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      // Along the view ray: x = A + z/16, y = B + z/16 (nearest point = largest z).
      const A = sy / 16 + sx / 32;
      const B = sy / 16 - sx / 32;
      let oz = -Infinity;
      let of = -1;
      let ob = -1;
      let tz = -Infinity;
      let tf = -1;
      let tb = -1;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        const zx = 16 * (b.x1 - A);
        const zy = 16 * (b.y1 - B);
        let hi = b.z1;
        let f = TOP;
        if (zx < hi) { hi = zx; f = RIGHT; }
        if (zy < hi) { hi = zy; f = LEFT; }
        const lo = Math.max(b.z0, 16 * (b.x0 - A), 16 * (b.y0 - B));
        if (lo > hi) continue;
        if (b.alpha < 1) {
          if (hi > tz) { tz = hi; tf = f; tb = i; }
        } else if (hi > oz) {
          oz = hi; of = f; ob = i;
        }
      }
      const k = py * W + px;
      if (ob >= 0) {
        const b = boxes[ob];
        const r = resolve(b, of, A + oz / 16 - b.x0, B + oz / 16 - b.y0, oz - b.z0);
        ramp[k] = r.ramp;
        shade[k] = r.sh;
        hex[k] = r.hex;
        face[k] = of;
        owner[k] = ob;
      }
      if (tb >= 0 && tz > oz) {
        const b = boxes[tb];
        const r = resolve(b, tf, A + tz / 16 - b.x0, B + tz / 16 - b.y0, tz - b.z0);
        glassHex[k] = r.hex;
        glassRamp[k] = r.ramp;
        glassAlpha[k] = b.alpha;
      }
    }
  }

  // Highlight the front edges of top faces (crisp, stylized edges).
  if (highlight) {
    for (let k = 0; k < N - W; k++) {
      const kb = k + W;
      if (face[k] === TOP && ramp[k] && owner[kb] === owner[k] && face[kb] > 0) {
        hex[k] = RAMPS[ramp[k]][Math.min(4, shade[k] + 1)];
      }
    }
  }

  // Outer 1px outline in the darkest shade of the neighbouring material.
  const outlineHex = new Array(N).fill(null);
  if (outline) {
    for (let py = 0; py < H; py++) {
      for (let px = 0; px < W; px++) {
        const k = py * W + px;
        if (hex[k] || glassHex[k]) continue;
        const ns = [];
        if (py < H - 1) ns.push(k + W);
        if (px > 0) ns.push(k - 1);
        if (px < W - 1) ns.push(k + 1);
        if (py > 0) ns.push(k - W);
        for (const n of ns) {
          if (hex[n]) { outlineHex[k] = ramp[n] ? RAMPS[ramp[n]][0] : FALLBACK_OUTLINE; break; }
          if (glassHex[n]) { outlineHex[k] = glassRamp[n] ? RAMPS[glassRamp[n]][0] : FALLBACK_OUTLINE; break; }
        }
      }
    }
  }

  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const mask = new Uint8Array(N); // 1 where the sprite has a visible pixel (picking, x-ray)
  for (let k = 0; k < N; k++) {
    const o = k * 4;
    if (hex[k] || glassHex[k] || outlineHex[k]) mask[k] = 1;
    if (hex[k]) {
      let [r, g, b] = rgb(hex[k]);
      if (glassHex[k]) {
        const [gr, gg, gb] = rgb(glassHex[k]);
        const a = glassAlpha[k];
        r = r * (1 - a) + gr * a;
        g = g * (1 - a) + gg * a;
        b = b * (1 - a) + gb * a;
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    } else if (glassHex[k]) {
      const [r, g, b] = rgb(glassHex[k]);
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = Math.round(glassAlpha[k] * 255);
    } else if (outlineHex[k]) {
      const [r, g, b] = rgb(outlineHex[k]);
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left, top, w: W, h: H, mask };
}

// True if the sprite has a visible pixel at sprite-local (px, py).
export function spriteHit(sprite, px, py) {
  px = Math.floor(px);
  py = Math.floor(py);
  if (px < 0 || py < 0 || px >= sprite.w || py >= sprite.h) return false;
  return sprite.mask[py * sprite.w + px] === 1;
}
