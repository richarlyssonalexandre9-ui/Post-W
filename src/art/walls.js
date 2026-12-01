// Wall block sprites (one tile, any height), cached by style and height.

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

function faceTex(style, u, z, h, hasWindow) {
  if (hasWindow && h >= 40 && style !== 'cut' && style !== 'jamb') {
    const w = windowTex(u, z);
    if (w) return w;
  }
  switch (style) {
    case 'cut':
      return 'cap';
    case 'jamb':
      return 'white';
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
export function wallSprite(left, right, hasWindow, h) {
  const key = `${left}|${right}|${hasWindow ? 1 : 0}|${h}`;
  let s = cache.get(key);
  if (!s) {
    const tex = (face, lx, ly, lz) => {
      if (face === 'top') return null;
      return face === 'left' ? faceTex(left, lx, lz, h, hasWindow) : faceTex(right, ly, lz, h, hasWindow);
    };
    s = rasterize([box(0, 0, 0, 1, 1, h, 'cap', tex)], { outline: false });
    cache.set(key, s);
  }
  return s;
}

// Walls animate in 2px steps so the cache stays small.
export const quantizeWallHeight = (h) => Math.round(h / 2) * 2;
