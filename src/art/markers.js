// Small procedural overlays: tile highlight, click marker, blob shadow.

import { makeCanvas } from './pixels.js';
import { rgb } from './palette.js';
import { ART } from '../config.js';

const HW = 16 * ART;
const HH = 8 * ART;

// A diamond (square of `size` tiles centered on the origin), as a ring or filled.
export function diamond(size, color, ring = true, alpha = 1) {
  const half = size / 2;
  const W = Math.ceil(size * 2 * HW) + 2;
  const H = Math.ceil(size * 2 * HH) + 2;
  const left = -Math.floor(W / 2);
  const top = -Math.floor(H / 2);
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const [r, g, b] = rgb(color);
  const edge = (0.045 * Math.max(0.5, size) * 2) / ART + 0.01;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      const sy = top + py + 0.5;
      const x = (sy / HH + sx / HW) / 2;
      const y = (sy / HH - sx / HW) / 2;
      const ax = Math.abs(x);
      const ay = Math.abs(y);
      if (ax > half || ay > half) continue;
      if (ring && half - ax > edge && half - ay > edge) continue;
      const o = (py * W + px) * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left, top, w: W, h: H };
}

// Light outline of a sprite (its edge pixels), used to highlight the object under the
// cursor. Cached on the sprite.
export function edgeSprite(sprite, color) {
  if (sprite.edge) return sprite.edge;
  const { w, h, mask } = sprite;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const [r, g, b] = rgb(color);
  const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      if (on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)) continue;
      const o = (y * w + x) * 4;
      img.data[o] = r;
      img.data[o + 1] = g;
      img.data[o + 2] = b;
      img.data[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  sprite.edge = { canvas };
  return sprite.edge;
}

export function blobShadow() {
  const W = 13 * ART + 1;
  const H = 6 * ART + 1;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const dx = (px + 0.5 - W / 2) / (W / 2);
      const dy = (py + 0.5 - H / 2) / (H / 2);
      const r = dx * dx + dy * dy;
      if (r <= 1) img.data[(py * W + px) * 4 + 3] = r < 0.45 ? 80 : 50;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left: -Math.floor(W / 2), top: -Math.floor(H / 2), w: W, h: H };
}
