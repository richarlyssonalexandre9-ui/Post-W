// Small procedural overlays: tile highlight, click marker, blob shadow.

import { makeCanvas } from './pixels.js';
import { rgb } from './palette.js';

// A diamond (square of `size` tiles centered on the origin), as a ring or filled.
export function diamond(size, color, ring = true, alpha = 1) {
  const half = size / 2;
  const W = Math.ceil(size * 32) + 2;
  const H = Math.ceil(size * 16) + 2;
  const left = -Math.floor(W / 2);
  const top = -Math.floor(H / 2);
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const [r, g, b] = rgb(color);
  const edge = 0.09 * Math.max(0.5, size);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const sx = left + px + 0.5;
      const sy = top + py + 0.5;
      const x = sy / 16 + sx / 32;
      const y = sy / 16 - sx / 32;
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

export function blobShadow() {
  const W = 15;
  const H = 7;
  const canvas = makeCanvas(W, H);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const dx = (px + 0.5 - W / 2) / (W / 2);
      const dy = (py + 0.5 - H / 2) / (H / 2);
      if (dx * dx + dy * dy <= 1) img.data[(py * W + px) * 4 + 3] = 70;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, left: -Math.floor(W / 2), top: -Math.floor(H / 2), w: W, h: H };
}
