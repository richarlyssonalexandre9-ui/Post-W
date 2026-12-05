// Wall pieces: thin slabs (see world.js), drawn as lit boxes with the wall finish of the
// room each face looks into. Each piece has a full-height sprite, a cut-down sprite
// (cutaway) and a cap; in between, the full sprite is clipped to the animated height.

import { ART, WALL_H, WALL_CUT_H } from '../config.js';
import { box, rasterize } from './raster.js';
import { hash2 } from './pixels.js';

const HW = 16 * ART;
const HH = 8 * ART;
const CAP = 1.5; // model px of dark rim at the top of every wall

const inR = (v, a, b) => v >= a && v < b;
const fr = (v) => v - Math.floor(v);

// --- Wall finishes. u: position along the wall (tiles, world space), z: model px. -------

function windowTex(u, z) {
  const c = fr(u);
  if (c < 0.2 || c > 0.8 || z < 17 || z >= 40) return null;
  if (z < 18.5) return z < 17.5 ? ['white', -1] : ['white', 1]; // sill
  if (c < 0.24 || c > 0.76 || z < 20 || z >= 38.5) return c < 0.22 || c > 0.78 || z >= 39.5 || z < 19 ? ['white', 0] : ['white', -0.6]; // frame
  if (Math.abs(c - 0.5) < 0.015 || inR(z, 29, 30)) return ['white', 0.4]; // mullions
  // Glass: sky outside, brighter near the top, with a diagonal glint.
  const g = (c * 30 + z * 0.9) % 13;
  if (g < 1.3) return ['glass', 1.6];
  return ['glass', 0.5 + (z - 20) / 18];
}

function doorTex(u, z) {
  const c = fr(u);
  if (c < 0.14 || c > 0.86 || z >= 37) return null;
  if (c < 0.19 || c > 0.81 || z >= 35.5) return ['white', c < 0.16 || c > 0.84 || z >= 36.5 ? 0 : -0.7]; // frame
  if (Math.abs(c - 0.72) < 0.03 && inR(z, 16, 18)) return ['metal', 1.5]; // knob
  if (c > 0.36 && c < 0.64 && inR(z, 26, 33)) return ['glass', inR(z, 26, 27) ? -0.5 : 1]; // small window
  const panel = (c > 0.27 && c < 0.73) && (inR(z, 4, 14) || inR(z, 17, 24));
  if (panel) {
    const edgeL = c < 0.29 || inR(z, 4, 4.5) || inR(z, 17, 17.5);
    const edgeR = c > 0.71 || inR(z, 13.5, 14) || inR(z, 23.5, 24);
    return ['woodDark', edgeL ? -0.8 : edgeR ? 0.8 : 0];
  }
  return ['woodDark', 0.2];
}

function trim(z, h, base = 'white', baseTop = 2.5) {
  if (z < baseTop) return [base, z > baseTop - 0.6 ? 1 : z < 0.5 ? -1 : 0]; // baseboard
  if (z < baseTop + 0.5) return -0.6; // contact shadow above the baseboard
  if (z >= h - CAP) return ['cap', 1];
  if (h >= WALL_H && z >= h - CAP - 2) return [base, z >= h - CAP - 0.5 ? -0.5 : 0.6]; // crown molding
  return null;
}

function finish(style, u, z, h) {
  switch (style) {
    case 'exterior': {
      if (z >= h - CAP) return ['cap', 1];
      if (z < 3) return ['paintGrey', hash2(Math.floor(u * 24), Math.floor(z)) > 0.7 ? -0.5 : -0.2]; // foundation
      const b = (z - 3) % 3; // lap siding: a shadow under each board
      if (b < 0.5) return ['siding', -1];
      if (b > 2.5) return ['siding', 0.6];
      return 'siding';
    }
    case 'jamb':
      if (z >= h - CAP) return ['cap', 1];
      return ['white', 0.2];
    case 'paintBlue': {
      const t = trim(z, h);
      if (t) return t;
      const s = fr(u * 6);
      if (s < 0.08) return ['paintBlue', 0.8]; // pinstripe
      if (s > 0.5 && s < 0.54) return ['paintBlue', -0.8];
      return 'paintBlue';
    }
    case 'paintSage': {
      const t = trim(z, h);
      if (t) return t;
      if (z < 15) {
        // Wainscoting: framed panels.
        const p = fr(u * 3);
        if (z > 13.5) return ['white', z > 14.5 ? 1 : 0]; // chair rail
        if (p < 0.08 || z < 4 || z > 12.5) return ['white', 0];
        return ['white', p < 0.12 || z > 12 ? -0.8 : p > 0.92 || z < 4.5 ? 0.8 : -0.25];
      }
      // Damask-like diamond lattice.
      const a = fr(u * 4 + z / 16);
      const b = fr(u * 4 - z / 16);
      if (Math.min(a, b) < 0.05) return ['paintSage', 0.8];
      return 'paintSage';
    }
    case 'paintGrey': {
      const t = trim(z, h, 'paintGrey', 1.5);
      if (t) return t;
      const n = hash2(Math.floor(u * 40), Math.floor(z * 1.5));
      return ['paintGrey', n > 0.85 ? 0.35 : n < 0.12 ? -0.35 : 0];
    }
    case 'kitchen': {
      const t = trim(z, h, 'woodLight');
      if (t) return t;
      if (inR(z, 15, 27)) {
        // Subway tiles.
        const row = Math.floor((z - 15) / 2);
        const off = row % 2 ? 0.125 : 0;
        const tu = fr(u * 4 + off);
        if (fr((z - 15) / 2) < 0.25 || tu < 0.04) return ['white', -0.9];
        return ['white', tu < 0.1 ? 1.2 : 0.8];
      }
      return 'paintYellow';
    }
    case 'bathroom': {
      if (z >= h - CAP) return ['cap', 1];
      if (z < 24) {
        const tu = fr(u * 4);
        const tz = fr(z / 4);
        if (tz < 0.12 || tu < 0.05) return ['tileFloor', -0.6];
        return ['tileFloor', tu < 0.12 || tz > 0.88 ? 1.4 : 1];
      }
      if (z < 25) return ['white', 1];
      return 'paintMint';
    }
    case 'paintCream':
    default: {
      const t = trim(z, h, 'woodDark');
      if (t) return t;
      if (inR(z, 33, 34)) return ['woodDark', z < 33.5 ? 0.8 : 1.2]; // picture rail
      if (inR(z, 32.5, 33)) return -0.8;
      return 'paintCream';
    }
  }
}

function faceTex(style, feature, u, z, h) {
  if (feature && style !== 'jamb') {
    const f = feature === 'door' ? doorTex(u, z) : h >= 40 ? windowTex(u, z) : null;
    if (f) return f;
  }
  return finish(style, u, z, h);
}

// --- Sprites ---------------------------------------------------------------------------

function pieceSprite(wl, h) {
  const tex = (face, lx, ly, lz) => {
    const z = lz + wl.z0;
    if (face === 'top') return -0.8;
    if (face === 'left') return faceTex(wl.styleY, wl.axis === 'x' ? wl.feature : null, wl.x0 + lx, z, h);
    return faceTex(wl.styleX, wl.axis === 'y' ? wl.feature : null, wl.y0 + ly, z, h);
  };
  return rasterize([box(wl.x0, wl.y0, wl.z0, wl.x1, wl.y1, h, 'cap', tex)], { outline: false, edges: false, shadows: false, highlight: false });
}

// Builds the sprites of a wall piece (stored on it).
export function buildWallSprites(wl) {
  wl.full = pieceSprite(wl, WALL_H);
  wl.cut = wl.lintel ? null : pieceSprite(wl, WALL_CUT_H);
  const capTex = (face) => (face === 'top' ? -0.8 : 1);
  wl.cap = rasterize([box(wl.x0, wl.y0, -CAP, wl.x1, wl.y1, 0, 'cap', capTex)], { outline: false, edges: false, shadows: false, highlight: false });
}

// Screen hexagon of the piece at height h, as 1px rows (for clipping), in art px.
function addClipRows(ctx, wl, h) {
  const P = (x, y, z) => [(x - y) * HW, (x + y) * HH - z * ART];
  const poly = [P(wl.x0, wl.y0, h), P(wl.x1, wl.y0, h), P(wl.x1, wl.y0, wl.z0), P(wl.x1, wl.y1, wl.z0), P(wl.x0, wl.y1, wl.z0), P(wl.x0, wl.y1, h)];
  let y0 = Infinity, y1 = -Infinity;
  for (const p of poly) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
  for (let y = Math.floor(y0); y < Math.ceil(y1); y++) {
    const yc = y + 0.5;
    let xl = Infinity, xr = -Infinity;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
        const x = a[0] + ((yc - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
        xl = Math.min(xl, x);
        xr = Math.max(xr, x);
      }
    }
    if (xr < xl) continue;
    const a = Math.ceil(xl - 0.5), b = Math.floor(xr - 0.5) + 1;
    if (b > a) ctx.rect(a, y, b - a, 1);
  }
}

// Draws a wall piece at its current height (world transform already set).
export function drawWall(ctx, wl) {
  const h = wl.h;
  if (h <= wl.z0 + 0.5) return;
  if (h >= WALL_H - 0.01) { ctx.drawImage(wl.full.canvas, wl.full.left, wl.full.top); return; }
  if (wl.cut && Math.abs(h - WALL_CUT_H) < 0.01) { ctx.drawImage(wl.cut.canvas, wl.cut.left, wl.cut.top); return; }
  ctx.save();
  ctx.beginPath();
  addClipRows(ctx, wl, h);
  ctx.clip();
  ctx.drawImage(wl.full.canvas, wl.full.left, wl.full.top);
  ctx.restore();
  const yo = -Math.round(h * ART);
  ctx.drawImage(wl.cap.canvas, wl.cap.left, wl.cap.top + yo);
}

// True if screen point (sx, sy) (art px, world space) is on the piece at its height.
export function wallHit(wl, sx, sy) {
  const A = (sy / HH + sx / HW) / 2;
  const B = (sy / HH - sx / HW) / 2;
  const lo = Math.max(wl.x0 - A, wl.y0 - B, wl.z0 / 16);
  const hi = Math.min(wl.x1 - A, wl.y1 - B, wl.h / 16);
  return lo <= hi && wl.h > wl.z0 + 0.5;
}

// Screen rectangle of the piece (art px).
export function wallRect(wl) {
  const s = wl.full;
  return { dx: s.left, dy: s.top, w: s.w, h: s.h };
}
