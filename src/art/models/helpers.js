// Small helpers shared by the furniture models.

import { box, cyl, ell, withProps } from '../geom.js';
import { hash3 } from '../pixels.js';

export const inRange = (v, a, b) => v >= a && v < b;
export const fr = (v) => v - Math.floor(v);

// Box with rounded edges (r: bevel radius in tiles).
export const RB = (x0, y0, z0, x1, y1, z1, mat, r = 0.02, tex = null, o = {}) =>
  withProps(box(x0, y0, z0, x1, y1, z1, mat, tex), { r, ...o });

// Four round legs under a rectangle (inset from its corners); top: radius scale at the top.
export function legs(x0, y0, x1, y1, z1, mat, { inset = 0.06, r = 0.03, top = 1, z0 = 0, o = {} } = {}) {
  const out = [];
  for (const x of [x0 + inset, x1 - inset]) {
    for (const y of [y0 + inset, y1 - inset]) out.push(cyl(x, y, z0, z1, r, r, mat, { top, ...o }));
  }
  return out;
}

// Small round knob / handle.
export const knob = (x, y, z, mat = 'metal', r = 0.022) => ell(x, y, z, r, r, r * 16, mat, { shine: 1 });

// Value noise in world space (hit.p is metric), for fabrics, leaves, stone.
export const noiseAt = (hit, s = 40) => hash3(Math.floor(hit.p[0] * s), Math.floor(hit.p[1] * s), Math.floor(hit.p[2] * s));

// Leaf clusters: a light/dark speckle that reads as foliage.
export const leafTex = (f, lx, ly, lz, p, hit) => {
  const n = noiseAt(hit, 34);
  return n > 0.72 ? 0.8 : n < 0.22 ? -0.8 : null;
};

// Soft fabric: a faint weave.
export const fabricTex = (f, lx, ly, lz, p, hit) => (noiseAt(hit, 60) > 0.88 ? -0.6 : null);

// Kitchen cabinet doors (front face): two doors with a gap, handles drawn as metal bars.
export const cabinetFronts = (f, lx, ly, lz) => {
  if (f !== 'left') return null;
  if (lz < 1.5) return ['woodDark', 0];
  if (inRange(lx, 0.49, 0.51)) return -1.2;
  if (inRange(lz, 11, 12)) return -0.8; // drawer line
  if ((Math.abs(lx - 0.44) < 0.02 || Math.abs(lx - 0.56) < 0.02) && inRange(lz, 7, 10)) return ['metal', 1];
  if (inRange(lz, 12, 13) && inRange(lx, 0.4, 0.6)) return ['metal', 1];
  return null;
};

// Panelled doors on a front face: frames [a, b] along x, between z0 and z1.
export function panelTex(frames, z0, z1) {
  return (lx, lz) => {
    for (const [a, b] of frames) {
      if (!inRange(lx, a, b) || !inRange(lz, z0, z1)) continue;
      if (lx < a + 0.025 || lz > z1 - 0.6) return -0.9; // shadowed top/left edge of the recess
      if (lx > b - 0.025 || lz < z0 + 0.6) return 0.8; // lit bottom/right edge
      return 0.25;
    }
    return null;
  };
}
