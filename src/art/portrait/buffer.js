// Pixel buffer for the portrait. Every pixel keeps its color and the outline color of the
// material it belongs to (used for the final silhouette outline).

import { rgb } from '../palette.js';
import { makeCanvas } from '../pixels.js';

export const PW = 72; // portrait size (3:4)
export const PH = 96;
export const CX = 36; // vertical axis of symmetry is between x = 35 and x = 36

export function createBuffer() {
  const color = new Array(PW * PH).fill(null);
  const outline = new Array(PW * PH).fill(null);
  const tag = new Array(PW * PH).fill(null);

  const inside = (x, y) => x >= 0 && y >= 0 && x < PW && y < PH;

  const buf = {
    // Set one pixel. `ramp` gives the silhouette outline color; `t` tags the layer.
    set(x, y, hex, ramp = null, t = null) {
      x = Math.round(x);
      y = Math.round(y);
      if (!inside(x, y) || !hex) return;
      const k = y * PW + x;
      color[k] = hex;
      if (ramp) outline[k] = ramp[0];
      tag[k] = t;
    },
    get(x, y) {
      return inside(x, y) ? color[y * PW + x] : null;
    },
    tagAt(x, y) {
      return inside(x, y) ? tag[y * PW + x] : null;
    },
    // Mirror pair: dx = 0 is the pair of pixels right next to the axis.
    sym(dx, y, hex, ramp, t) {
      buf.set(CX - 1 - dx, y, hex, ramp, t);
      buf.set(CX + dx, y, hex, ramp, t);
    },
    symRow(y, dx0, dx1, hex, ramp, t) {
      for (let dx = dx0; dx <= dx1; dx++) buf.sym(dx, y, hex, ramp, t);
    },

    // 1px outline around everything drawn so far, then the backdrop.
    finish(backdrop) {
      const add = [];
      for (let y = 0; y < PH; y++) {
        for (let x = 0; x < PW; x++) {
          if (color[y * PW + x]) continue;
          for (const [nx, ny] of [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]) {
            if (!inside(nx, ny)) continue;
            const k = ny * PW + nx;
            if (color[k]) {
              add.push([x, y, outline[k] || '#120e15']);
              break;
            }
          }
        }
      }
      for (const [x, y, c] of add) color[y * PW + x] = c;
      for (let y = 0; y < PH; y++) {
        const band = backdrop[Math.min(backdrop.length - 1, Math.floor((y / PH) * backdrop.length))];
        for (let x = 0; x < PW; x++) if (!color[y * PW + x]) color[y * PW + x] = band;
      }
    },

    toCanvas() {
      const canvas = makeCanvas(PW, PH);
      const ctx = canvas.getContext('2d');
      const img = ctx.createImageData(PW, PH);
      for (let k = 0; k < PW * PH; k++) {
        if (!color[k]) continue;
        const [r, g, b] = rgb(color[k]);
        img.data[k * 4] = r;
        img.data[k * 4 + 1] = g;
        img.data[k * 4 + 2] = b;
        img.data[k * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return canvas;
    },
  };
  return buf;
}

// Smooth interpolation through control points [[y, value], ...] (sorted by y).
export function curve(points, y) {
  if (y <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [y1, v1] = points[i];
    if (y <= y1) {
      const [y0, v0] = points[i - 1];
      const t = (y - y0) / (y1 - y0);
      const s = t * t * (3 - 2 * t);
      return v0 + (v1 - v0) * s;
    }
  }
  return points[points.length - 1][1];
}
