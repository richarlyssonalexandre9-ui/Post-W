// In-game person: hair (12 styles) and facial hair. Each style paints the scalp (a
// hairline in normalized head coordinates, see person/head.js) and adds volume: clumps
// (ellipsoids) over the head, plus drapes, a ponytail or a bun.

import { ell, cap, rotZ } from '../geom.js';
import { hash2 } from '../pixels.js';
import { noiseAt } from '../models/helpers.js';
import { numeric } from '../../data/appearance.js';

const ZU = 16;

// Hairlines: v above which the scalp is hair, at the front (w = 1), side (w = 0), back (w = -1).
const LINES = {
  buzz: [0.42, 0.0, -0.45],
  short: [0.42, 0.05, -0.45],
  sidePart: [0.38, 0.05, -0.45],
  slicked: [0.48, 0.1, -0.4],
  curly: [0.4, 0.0, -0.45],
  afro: [0.38, -0.1, -0.5],
  mohawk: [0.45, 0.0, -0.45],
  bob: [0.22, -0.75, -1.2],
  long: [0.4, -0.65, -1.2],
  ponytail: [0.44, 0.05, -0.35],
  bun: [0.44, 0.05, -0.35],
};

const smooth = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function lineFn(a) {
  const L = LINES[a.hairStyle];
  if (!L) return null;
  const front = L[0] + 0.06 * numeric(a, 'foreheadHeight');
  return (w) => (w >= 0 ? L[1] + (front - L[1]) * smooth(0.15, 0.75, w) : L[1] + (L[2] - L[1]) * smooth(0.15, 0.75, -w));
}

const strands = (hit) => {
  const n = noiseAt(hit, 40);
  return n > 0.86 ? 0.55 : n < 0.08 ? -0.55 : 0;
};

// Scalp and facial hair: returns (u, v, w, hit) -> texture result or null.
export function hairPaint(a, C) {
  const line = lineFn(a);
  const style = a.hairStyle;
  const fh = a.facialHair;
  return (u, v, w, hit) => {
    const au = Math.abs(u);
    if (line && v > line(w)) {
      if (style === 'buzz' || (style === 'mohawk' && au > 0.2)) return [C.hair, -1.2];
      if (style === 'sidePart' && near(u, -0.38, 0.035) && v > 0.55) return [C.skin, -0.4];
      return [C.hair, (C.strands || strands)(hit)];
    }
    if (fh === 'none' || w < -0.3) return null;
    const mouth = au < 0.17 && v > -0.62 && v < -0.41;
    const mustache = au < 0.26 && v >= -0.43 && v < -0.32 && w > 0.5;
    const chin = au < 0.26 && v < -0.62;
    const full = !mouth && (v < -0.3 || (au > 0.58 && v < 0.02));
    let on = false;
    if (fh === 'mustache') on = mustache;
    else if (fh === 'goatee') on = mustache || chin;
    else on = full;
    if (!on) return null;
    if (fh === 'stubble') return noiseAt(hit, 90) > 0.55 ? [C.hair, -0.2] : [C.skin, -0.45];
    return [C.hair, (C.strands || strands)(hit)];
  };
}
const near = (v, c, h) => Math.abs(v - c) < h;

// Clumps of hair over the head where the scalp is hair. opts: s (clump radius, tiles),
// out (offset from the surface), n (clumps around the widest ring), margin (above the
// hairline), phi0 (lowest elevation), filter(psi, phi).
function clumps(H, line, mat, o) {
  const [cx, cy, cz] = H.c;
  const [rx, ry, rz] = H.r;
  const out = [];
  const rings = 6;
  for (let j = 0; j <= rings; j++) {
    const phi = o.phi0 + ((Math.PI / 2 - o.phi0) * j) / rings;
    const n = Math.max(1, Math.round(o.n * Math.cos(phi)));
    for (let k = 0; k < n; k++) {
      const psi = ((k + (j % 2) * 0.5) / n) * Math.PI * 2 + (hash2(j, k) - 0.5) * 0.3;
      const d = [Math.sin(psi) * Math.cos(phi), Math.cos(psi) * Math.cos(phi), Math.sin(phi)];
      if (d[2] < line(d[1]) + o.margin) continue;
      if (o.filter && !o.filter(psi, phi)) continue;
      const s = o.s * (0.85 + 0.3 * hash2(k + 7, j + 3));
      const p = [cx + d[0] * (rx + o.out), cy + d[1] * (ry + o.out), cz + d[2] * (rz + o.out)];
      out.push(ell(p[0], p[1], p[2] * ZU, s, s, s * ZU * (o.squash || 0.85), mat, { tex: o.tex }));
    }
  }
  return out;
}

// A plane in normalized head coordinates (a*u + b*w + c*v >= d), as a metric clip plane.
function plane(H, a, b, c, d) {
  const [cx, cy, cz] = H.c;
  const [rx, ry, rz] = H.r;
  return [a / rx, b / ry, c / rz, d + (a * cx) / rx + (b * cy) / ry + (c * cz) / rz];
}

// A smooth shell of hair over the head, e tiles thick, kept above the hairline plane
// (front and back hairline heights vf, vb) or with the face cut out (cut).
function shell(H, mat, tex, e, o = {}) {
  const [cx, cy, cz] = H.c;
  const [rx, ry, rz] = H.r;
  const g = o.grow || [0, 0, 0];
  const p = { tex, shine: o.shine };
  if (o.vf != null) p.clip = [plane(H, 0, -(o.vf - o.vb) / 2, 1, (o.vf + o.vb) / 2)];
  if (o.face) p.cut = [plane(H, 0, 1, 0, o.face[0]), plane(H, 0, 0, -1, -o.face[1])];
  if (o.bottom != null) p.clip = [...(p.clip || []), plane(H, 0, 0, 1, o.bottom)];
  return ell(cx, cy + (o.dy || 0), (cz + (o.dz || 0)) * ZU, rx + e + g[0], ry + e + g[1], (rz + e + g[2]) * ZU, mat, p);
}

// Volume of the hair style, around the head H (see body.js).
export function hairPrims(a, C, H) {
  const style = a.hairStyle;
  const L = LINES[style];
  if (!L || style === 'buzz') return [];
  const line = lineFn(a);
  const vf = L[0] + 0.06 * numeric(a, 'foreheadHeight');
  const vb = L[2];
  const [cx, cy, cz] = H.c;
  const [rx, ry, rz] = H.r;
  const tex = (f, lx, ly, lz, p, hit) => [C.hair, (C.strands || strands)(hit)];
  const dark = (f, lx, ly, lz, p, hit) => [C.hair, -1];
  const shiny = (f, lx, ly, lz, p, hit) => [C.hair, hit.n[2] > 0.55 && noiseAt(hit, 40) > 0.45 ? 1 : 0];
  const M = C.hair;
  const out = [];
  const Z = (z) => z * ZU;
  // Small tufts along the front hairline.
  const tufts = (n, size, lift) => {
    for (let k = 0; k < n; k++) {
      const u = (k / (n - 1) - 0.5) * 1.1;
      const v = vf + lift;
      const w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      out.push(ell(cx + u * (rx + 0.01), cy + w * (ry + 0.01), Z(cz + v * (rz + 0.01)), size, size, size * ZU * 0.8, M, { tex }));
    }
  };
  switch (style) {
    case 'short':
      out.push(shell(H, M, tex, 0.022, { vf, vb: Math.max(vb, -0.6) }));
      tufts(4, 0.05, 0.12);
      break;
    case 'sidePart':
      out.push(shell(H, M, tex, 0.022, { vf, vb }));
      out.push(ell(cx + 0.05, cy + ry * 0.6, Z(cz + rz * 0.74), 0.11, 0.075, 1.3, M, { tex, rot: rotZ(0.4) }));
      break;
    case 'slicked':
      out.push(shell(H, M, shiny, 0.016, { vf, vb, shine: 0.5 }));
      break;
    case 'curly':
      out.push(shell(H, M, dark, 0.012, { vf, vb }));
      out.push(...clumps(H, line, M, { s: 0.058, out: 0.01, n: 12, margin: 0.14, phi0: 0, tex, squash: 1 }));
      break;
    case 'afro':
      out.push(shell(H, M, dark, 0.03, { vf, vb }));
      out.push(...clumps(H, line, M, { s: 0.095, out: 0.05, n: 10, margin: 0.12, phi0: -0.5, tex, squash: 1 }));
      break;
    case 'mohawk':
      for (let k = 0; k <= 6; k++) {
        const t = 0.55 + (k / 6) * 2.1;
        const d = [0, Math.cos(t), Math.sin(t)];
        out.push(ell(cx, cy + d[1] * (ry + 0.02), Z(cz + d[2] * (rz + 0.035)), 0.035, 0.055, 1.6, M, { tex }));
      }
      break;
    case 'bob':
    case 'long': {
      const bob = style === 'bob';
      out.push(shell(H, M, tex, 0.026, { face: bob ? [0.25, 0.22] : [0.25, 0.38] }));
      out.push(ell(cx, cy - 0.03, Z(cz - rz * 0.3), rx * 0.95, ry * 0.8, Z(rz * 0.85), M, { tex: dark }));
      const end = bob ? cz - rz * 0.95 : cz - rz * 1.75;
      const r = bob ? 0.062 : 0.05;
      for (const s of [-1, 1]) {
        out.push(cap(cx + s * rx * 0.9, cy + (bob ? 0.02 : -0.02), Z(cz), cx + s * rx * (bob ? 0.92 : 0.85), cy + (bob ? 0.02 : -0.03), Z(end), r, M, { tex }));
        if (bob) out.push(cap(cx + s * rx * 0.75, cy - ry * 0.55, Z(cz), cx + s * rx * 0.78, cy - ry * 0.55, Z(end), r, M, { tex }));
      }
      for (const x of [-0.11, -0.055, 0, 0.055, 0.11]) out.push(cap(cx + x, cy - ry * 0.72, Z(cz + rz * 0.1), cx + x * 1.05, cy - ry * 0.78, Z(end), bob ? 0.068 : 0.06, M, { tex }));
      break;
    }
    case 'ponytail':
    case 'bun':
      out.push(shell(H, M, tex, 0.016, { vf, vb }));
      if (style === 'bun') out.push(ell(cx, cy - ry * 0.55, Z(cz + rz * 0.95), 0.085, 0.085, 1.4, M, { tex }));
      else {
        const tie = [cx, cy - ry * 0.98, cz + rz * 0.2];
        out.push(ell(tie[0], tie[1], Z(tie[2]), 0.04, 0.04, 0.6, 'black'));
        out.push(cap(tie[0], tie[1] - 0.03, Z(tie[2]), tie[0], tie[1] - 0.07, Z(cz - rz * 1.5), 0.045, M, { tex }));
      }
      break;
    default:
  }
  return out;
}
