// Wall block sprites (one tile, any height), cached by style, feature and height.
// feature: null | 'window' | 'door' (a closed door drawn on the wall's visible faces).

import { box, rasterize } from './raster.js';

const cache = new Map();

function windowTex(u, z) {
  if (u < 0.22 || u > 0.78 || z < 18 || z >= 39) return null;
  if (z < 20) return ['white', 1]; // sill
  if (u < 0.22 + 1 / 16 || u > 0.78 - 1 / 16 || z < 21 || z >= 38) return 'white'; // frame
  if (Math.abs(u - 0.5) < 1 / 32 || (z >= 29 && z < 30)) return 'white'; // mullions
  const streak = (u * 16 + z) % 11 < 2;
  return ['glass', streak ? 2 : 1];
}

function doorTex(u, z) {
  if (u < 0.16 || u > 0.84 || z >= 38) return null;
  if (u < 0.16 + 1 / 16 || u > 0.84 - 1 / 16 || z >= 37) return 'white'; // frame
  if (Math.abs(u - 0.7) < 0.035 && z >= 17 && z < 19) return ['metal', 2]; // knob
  if (u > 0.34 && u < 0.66 && z >= 27 && z < 34) return ['glass', 1]; // small window
  if (u > 0.3 && u < 0.7 && ((z >= 6 && z < 7) || (z >= 21 && z < 22))) return ['woodDark', -1]; // panels
  return 'woodDark';
}

function faceTex(style, u, z, h, feature) {
  if (feature && style !== 'cut') {
    const f = feature === 'door' ? doorTex(u, z) : h >= 40 ? windowTex(u, z) : null;
    if (f) return f;
  }
  switch (style) {
    case 'cut':
      return 'cap';
    case 'exterior':
      if (Math.floor(z) % 6 === 0) return ['siding', -1];
      return 'siding';
    case 'paintBlue':
      if (z < 3) return 'white';
      if (z < 4) return ['white', -1];
      return Math.floor(u * 16) % 4 === 0 ? ['paintBlue', 1] : 'paintBlue';
    case 'paintCream':
      if (z < 3) return 'woodDark';
      return 'paintCream';
    case 'paintGrey':
      if (z < 3) return ['paintGrey', -1];
      return 'paintGrey';
    case 'paintSage':
      if (z < 3) return 'white';
      if (z >= 30 && z < 31) return ['white', 0]; // picture rail
      return 'paintSage';
    case 'kitchen':
      if (z < 3) return 'woodLight';
      if (z >= 15 && z < 27) {
        const grout = Math.floor(z) % 3 === 0 || Math.floor(u * 16) % 3 === 0;
        return grout ? ['white', -1] : ['white', 1];
      }
      return 'paintYellow';
    case 'bathroom':
      if (z < 24) {
        const grout = Math.floor(z) % 6 === 0 || Math.floor(u * 16) % 4 === 0;
        return grout ? ['tileFloor', 0] : ['tileFloor', 1];
      }
      if (z < 25) return 'white';
      return 'paintMint';
    default:
      return 'paintCream';
  }
}

// left / right: style of the +y and +x faces. h: height in px.
export function wallSprite(left, right, feature, h) {
  const key = `${left}|${right}|${feature || ''}|${h}`;
  let s = cache.get(key);
  if (!s) {
    const tex = (face, lx, ly, lz) => {
      if (face === 'top') return null;
      return face === 'left' ? faceTex(left, lx, lz, h, feature) : faceTex(right, ly, lz, h, feature);
    };
    s = rasterize([box(0, 0, 0, 1, 1, h, 'cap', tex)], { outline: false });
    cache.set(key, s);
  }
  return s;
}

// Walls animate in 2px steps so the cache stays small.
export const quantizeWallHeight = (h) => Math.round(h / 2) * 2;
