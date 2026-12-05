// Furniture models for living spaces: bedroom, living room, storage, hall.
// Conventions: see src/art/furniture.js. Units: x, y in tiles, z in model px.

import { box as B, ell, cyl, cap, rotX, rotY, rotZ, matMul } from '../geom.js';
import { RB, legs, knob, inRange, fr, leafTex, fabricTex, panelTex } from './helpers.js';

// A leafy bush: clusters of ellipsoids around (cx, cy), from z0 up to about z1.
function foliage(cx, cy, z0, z1, spread, n = 9, seed = 0) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const a = (k + seed) * 2.39996;
    const t = k / (n - 1);
    const rad = spread * (0.35 + 0.65 * Math.sin(Math.PI * (0.25 + 0.6 * t)));
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    const z = z0 + (z1 - z0) * (0.25 + 0.7 * t);
    const s = spread * (0.95 - 0.35 * t);
    out.push(cap(cx, cy, z0, x, y, z - 1, 0.012, 'plant', { cast: false }));
    out.push(ell(x, y, z, s, s * 0.85, s * 13, k % 3 === 0 ? 'leafLight' : 'plant', { tex: leafTex, rot: rotZ(a) }));
  }
  return out;
}

const bookColors = ['fabricRed', 'fabricBlue', 'fabricGreen', 'cream', 'paintYellow', 'fabricBlue', 'cardboard', 'fabricRed', 'white', 'fabricGreen'];
const spine = (f, lx, ly, lz, p) => (f === 'left' && inRange(lz, p.z1 - p.z0 - 2, p.z1 - p.z0 - 1.2) ? 1 : null);

// A row of books on a shelf from x0 to x1 at height z, depth y0..y1.
function books(x0, x1, z, y0, y1, seed, hMax = 7.5) {
  const out = [];
  let x = x0;
  let k = seed;
  while (x < x1 - 0.05) {
    const w = 0.045 + ((k * 7) % 4) * 0.012;
    const h = hMax - ((k * 5) % 4) * 0.8;
    if (x + w > x1) break;
    out.push(RB(x, y0 + ((k * 3) % 3) * 0.01, z, x + w, y1, z + h, bookColors[k % bookColors.length], 0.006, spine));
    x += w + 0.004;
    k++;
  }
  return out;
}

export const ROOM_MODELS = {
  bed() {
    const headTex = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      return panelTex([[0.12, 0.66], [0.74, 1.28]], 9, 17)(lx, lz);
    };
    const quilt = (f, lx, ly) => {
      if (f !== 'top') return null;
      if (fr(ly * 3.2) < 0.05 || fr(lx * 3.2) < 0.04) return -0.7; // quilting seams
      return null;
    };
    const throwTex = (f, lx) => (fr(lx * 5) < 0.18 ? ['cream', 0] : null);
    return [
      ...legs(0, 0.1, 1.4, 2.0, 2.5, 'woodDark', { inset: 0.07, r: 0.035 }),
      RB(0.02, 0.1, 2, 1.38, 1.98, 7, 'woodDark', 0.025),
      RB(0, 0, 0, 1.4, 0.12, 19, 'woodDark', 0.03, headTex),
      cap(0.03, 0.06, 19.3, 1.37, 0.06, 19.3, 0.07, 'woodDark'),
      RB(0.06, 0.13, 7, 1.34, 1.94, 11.5, 'white', 0.06),
      ell(0.39, 0.34, 12.6, 0.25, 0.15, 2.4, 'white', { rot: rotZ(0.06) }),
      ell(1.01, 0.34, 12.6, 0.25, 0.15, 2.4, 'white', { rot: rotZ(-0.05) }),
      RB(0.04, 0.6, 9, 1.36, 0.76, 13.2, 'white', 0.06),
      // The blanket is pushed to one side (the bed is unmade).
      RB(0.3, 0.84, 7.5, 1.38, 1.96, 12.8, 'fabricBlue', 0.08, quilt, { rot: rotZ(-0.07) }),
      ell(0.36, 1.2, 12.2, 0.11, 0.34, 2, 'fabricBlue', { rot: rotZ(0.2), tex: fabricTex }),
      RB(0.02, 1.5, 7, 1.38, 1.8, 13.4, 'fabricRed', 0.06, throwTex),
    ];
  },

  nightstand() {
    const drawers = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 6.6, 7.3)) return -1;
      return null;
    };
    return [
      ...legs(0, 0, 0.5, 0.45, 1.6, 'woodDark', { inset: 0.05, r: 0.025 }),
      RB(0.02, 0.02, 1.5, 0.48, 0.43, 12, 'woodDark', 0.02, drawers),
      RB(0, 0, 12, 0.5, 0.45, 13, 'woodDark', 0.015),
      knob(0.25, 0.44, 9.6, 'brass'),
      knob(0.25, 0.44, 4.4, 'brass'),
      cyl(0.24, 0.18, 13, 13.8, 0.075, 0.075, 'brass', { shine: 0.6 }),
      ell(0.24, 0.18, 16.4, 0.07, 0.07, 2.8, 'fabricBlue', { shine: 0.7 }),
      cyl(0.24, 0.18, 19, 21, 0.012, 0.012, 'brass'),
      cyl(0.24, 0.18, 20, 26, 0.13, 0.13, 'cream', { top: 0.68, tex: fabricTex }),
      RB(0.34, 0.27, 13, 0.46, 0.41, 14.2, 'fabricRed', 0.008),
    ];
  },

  wardrobe() {
    const doorsP = panelTex([[0.08, 0.44], [0.56, 0.92]], 6, 36);
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lx, 0.495, 0.505)) return -1.2;
      return doorsP(lx, lz);
    };
    return [
      RB(0.03, 0.04, 0, 0.97, 0.52, 2.2, 'woodDark', 0.015),
      RB(0.01, 0.01, 2, 0.99, 0.54, 40, 'woodLight', 0.02, doors),
      RB(0, 0, 40, 1.0, 0.55, 42.5, 'woodDark', 0.025),
      knob(0.46, 0.545, 21, 'brass'),
      knob(0.54, 0.545, 21, 'brass'),
    ];
  },

  desk() {
    const drawers = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 4.4, 5.1) || inRange(lz, 8.6, 9.3)) return -1;
      return null;
    };
    const screen = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 7.5, 8.5) && inRange(lx, 0.06, 0.24)) return ['screen', 2];
      if ((inRange(lz, 5, 5.6) || inRange(lz, 3.4, 4)) && inRange(lx, 0.06, 0.42)) return ['screen', 1];
      if (inRange(lx, 0.36, 0.52) && inRange(lz, 3, 8.5)) return ['white', -0.5];
      return lz > 6 ? 0.4 : -0.4;
    };
    const keys = (f, lx, ly) => (f === 'top' && (fr(lx * 28) < 0.25 || fr(ly * 28) < 0.25) ? -1 : null);
    return [
      cyl(0.08, 0.08, 0, 13, 0.03, 0.03, 'woodLight'),
      cyl(0.08, 0.52, 0, 13, 0.03, 0.03, 'woodLight'),
      RB(0.94, 0.04, 0, 1.36, 0.56, 13, 'woodLight', 0.015, drawers),
      knob(1.15, 0.565, 2.6, 'metal', 0.018),
      knob(1.15, 0.565, 6.8, 'metal', 0.018),
      knob(1.15, 0.565, 11, 'metal', 0.018),
      RB(0, 0, 13, 1.4, 0.6, 14.8, 'woodLight', 0.02),
      ell(0.6, 0.17, 15, 0.11, 0.07, 0.8, 'black'),
      RB(0.575, 0.13, 14.8, 0.625, 0.17, 21, 'black', 0.01),
      RB(0.28, 0.14, 19, 0.92, 0.2, 31, 'black', 0.015),
      B(0.31, 0.2, 20, 0.89, 0.205, 30, 'screen', screen),
      RB(0.38, 0.3, 14.8, 0.82, 0.43, 15.6, 'metal', 0.01, keys),
      ell(0.92, 0.37, 15.1, 0.035, 0.05, 0.7, 'black', { shine: 0.5 }),
      cyl(1.16, 0.33, 14.8, 18.2, 0.05, 0.05, 'fabricRed', { shine: 0.4 }),
      cap(1.215, 0.33, 15.6, 1.215, 0.33, 17.3, 0.012, 'fabricRed'),
      cyl(1.3, 0.13, 14.8, 17.5, 0.035, 0.035, 'metal'),
      cap(1.29, 0.12, 17, 1.27, 0.1, 20, 0.008, 'paintYellow'),
      cap(1.31, 0.14, 17, 1.33, 0.13, 19.6, 0.008, 'fabricBlue'),
    ];
  },

  deskChair() {
    const c = 0.225;
    const out = [];
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.3;
      const x = c + Math.cos(a) * 0.19;
      const y = c + Math.sin(a) * 0.19;
      out.push(cap(c, c, 1.6, x, y, 1.2, 0.02, 'metal'));
      out.push(ell(x, y, 0.7, 0.025, 0.025, 0.7, 'black'));
    }
    out.push(cyl(c, c, 1.5, 9, 0.024, 0.024, 'metal', { shine: 1 }));
    out.push(RB(0.03, 0.05, 8.8, 0.42, 0.44, 11.6, 'black', 0.06, fabricTex));
    out.push(cap(c, 0.07, 10, c, 0.05, 15, 0.018, 'metal'));
    out.push(RB(0.05, 0.03, 12.5, 0.4, 0.1, 25, 'black', 0.05, fabricTex, { rot: rotX(0.1) }));
    out.push(cap(0.04, 0.2, 14.5, 0.04, 0.38, 14.5, 0.02, 'black'));
    out.push(cap(0.41, 0.2, 14.5, 0.41, 0.38, 14.5, 0.02, 'black'));
    out.push(cap(0.04, 0.3, 11, 0.04, 0.3, 14.5, 0.012, 'metal'));
    out.push(cap(0.41, 0.3, 11, 0.41, 0.3, 14.5, 0.012, 'metal'));
    return out;
  },

  plant() {
    return [
      cyl(0.2, 0.2, 0, 7, 0.115, 0.115, 'terracotta', { top: 1.25 }),
      cyl(0.2, 0.2, 7, 8.6, 0.155, 0.155, 'terracotta'),
      cyl(0.2, 0.2, 8.4, 8.8, 0.13, 0.13, 'woodDark', { cast: false }),
      ...foliage(0.2, 0.2, 10, 25, 0.12, 13),
    ];
  },

  consoleTable() {
    const apron = (f, lx, ly, lz) => (f === 'left' && Math.abs(lx - 0.45) < 0.15 && inRange(lz, 10.8, 11.6) ? -0.8 : null);
    return [
      ...legs(0, 0, 0.9, 0.35, 10.6, 'woodDark', { inset: 0.05, r: 0.022, top: 1.4 }),
      RB(0.03, 0.03, 10.4, 0.87, 0.32, 12.2, 'woodDark', 0.01, apron),
      RB(0, 0, 12, 0.9, 0.35, 13.4, 'woodDark', 0.015),
      knob(0.45, 0.325, 11.3, 'brass', 0.016),
      RB(0.1, 0.08, 13.4, 0.42, 0.28, 14.4, 'fabricRed', 0.008, null, { rot: rotZ(0.08) }),
      RB(0.12, 0.09, 14.4, 0.38, 0.26, 15.2, 'cream', 0.008, null, { rot: rotZ(-0.06) }),
      cyl(0.66, 0.17, 13.4, 18, 0.06, 0.06, 'white', { top: 1.3, shine: 0.6 }),
      ...foliage(0.66, 0.17, 18, 24, 0.05, 6, 3),
    ];
  },

  shelf() {
    const out = [
      RB(0, 0, 0, 1.4, 0.04, 33, 'woodDark', 0.008, () => -0.8),
      RB(0, 0, 0, 0.05, 0.4, 33, 'woodDark', 0.012),
      RB(1.35, 0, 0, 1.4, 0.4, 33, 'woodDark', 0.012),
      RB(0, 0, 31.5, 1.4, 0.41, 33.5, 'woodDark', 0.015),
    ];
    for (const z of [0, 10.5, 21]) out.push(RB(0.05, 0.04, z, 1.35, 0.4, z + 1.6, 'woodDark', 0.006));
    out.push(...books(0.08, 0.7, 1.6, 0.08, 0.36, 0));
    out.push(RB(0.78, 0.08, 1.6, 1.28, 0.36, 6.2, 'cardboard', 0.01));
    out.push(...books(0.1, 0.5, 12.1, 0.1, 0.36, 4, 6.5));
    out.push(RB(0.56, 0.06, 12.1, 0.62, 0.34, 18, 'fabricGreen', 0.006, spine, { rot: rotY(0.32) }));
    out.push(ell(1.05, 0.22, 15.2, 0.09, 0.09, 3.1, 'fabricBlue', { shine: 0.8 }));
    out.push(cyl(1.05, 0.22, 17.8, 19.5, 0.035, 0.035, 'fabricBlue', { shine: 0.8 }));
    out.push(...books(0.68, 1.3, 22.6, 0.08, 0.36, 7, 7));
    out.push(RB(0.12, 0.1, 22.6, 0.52, 0.34, 25.6, 'paintGrey', 0.03));
    return out;
  },

  armchair() {
    const worn = (f, lx, ly, lz, p, hit) => fabricTex(f, lx, ly, lz, p, hit);
    return [
      ...legs(0, 0, 0.8, 0.75, 1.8, 'woodDark', { inset: 0.07, r: 0.025, top: 1.3 }),
      RB(0.03, 0.04, 1.5, 0.77, 0.73, 8, 'fabricGreen', 0.06, worn),
      RB(0.03, 0.02, 6, 0.77, 0.22, 24, 'fabricGreen', 0.09, worn),
      RB(0, 0.1, 6, 0.16, 0.75, 15, 'fabricGreen', 0.075, worn),
      RB(0.64, 0.1, 6, 0.8, 0.75, 15, 'fabricGreen', 0.075, worn),
      RB(0.15, 0.2, 7.5, 0.65, 0.74, 11.2, 'fabricGreen', 0.07, worn),
      RB(0.17, 0.19, 10, 0.63, 0.31, 20, 'fabricGreen', 0.08, worn),
    ];
  },

  sofa() {
    return [
      ...legs(0, 0, 2.0, 0.85, 1.8, 'woodDark', { inset: 0.08, r: 0.025, top: 1.3 }),
      RB(0.03, 0.04, 1.5, 1.97, 0.83, 7.5, 'fabricRed', 0.06, fabricTex),
      RB(0.04, 0.02, 6, 1.96, 0.24, 21, 'fabricRed', 0.1, fabricTex),
      RB(0, 0.06, 6, 0.22, 0.85, 14.5, 'fabricRed', 0.09, fabricTex),
      RB(1.78, 0.06, 6, 2.0, 0.85, 14.5, 'fabricRed', 0.09, fabricTex),
      RB(0.22, 0.24, 7, 1.005, 0.83, 10.8, 'fabricRed', 0.075, fabricTex),
      RB(0.995, 0.24, 7, 1.78, 0.83, 10.8, 'fabricRed', 0.075, fabricTex),
      RB(0.24, 0.2, 10, 1.005, 0.4, 19.5, 'fabricRed', 0.09, fabricTex),
      RB(0.995, 0.2, 10, 1.76, 0.4, 19.5, 'fabricRed', 0.09, fabricTex),
      ell(0.42, 0.44, 14, 0.15, 0.07, 3.6, 'cream', { rot: matTilt(0.25, 0.2), tex: fabricTex }),
    ];
  },

  tvStand() {
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lx, 0.465, 0.475) || inRange(lx, 0.925, 0.935)) return -1.2;
      return null;
    };
    // The TV is off: dark glass with a soft reflection.
    const screen = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      const g = (lx * 16 + lz) % 16;
      return g < 2.5 ? ['black', 1.6] : g < 3.2 ? ['black', 0.8] : ['black', 0.4];
    };
    return [
      ...legs(0, 0, 1.4, 0.45, 1.8, 'metal', { inset: 0.06, r: 0.02 }),
      RB(0, 0, 1.6, 1.4, 0.45, 10, 'woodDark', 0.02, doors),
      knob(0.42, 0.45, 6.5, 'brass', 0.016),
      knob(0.52, 0.45, 6.5, 'brass', 0.016),
      knob(0.88, 0.45, 6.5, 'brass', 0.016),
      knob(0.98, 0.45, 6.5, 'brass', 0.016),
      RB(0.52, 0.12, 10, 0.88, 0.3, 10.6, 'black', 0.02),
      RB(0.67, 0.17, 10.4, 0.73, 0.21, 13, 'black', 0.01),
      RB(0.1, 0.16, 12, 1.3, 0.22, 30.5, 'black', 0.015),
      B(0.13, 0.22, 13, 1.27, 0.224, 29.5, 'black', screen),
      RB(1.02, 0.22, 10, 1.3, 0.4, 11.4, 'metal', 0.015),
      ell(1.16, 0.4, 10.7, 0.012, 0.004, 0.2, 'screen', { emit: 3 }),
    ];
  },

  coffeeTable() {
    return [
      ...legs(0, 0, 1.0, 0.6, 8, 'woodLight', { inset: 0.07, r: 0.028, top: 1.3 }),
      RB(0.06, 0.06, 2.6, 0.94, 0.54, 3.6, 'woodLight', 0.015),
      RB(0, 0, 8, 1.0, 0.6, 10, 'woodLight', 0.04),
      RB(0.12, 0.14, 10, 0.44, 0.4, 10.4, 'fabricBlue', 0.006, null, { rot: rotZ(0.15) }),
      RB(0.15, 0.17, 10.4, 0.43, 0.38, 10.7, 'cream', 0.006, null, { rot: rotZ(0.02) }),
      cyl(0.72, 0.28, 10, 13.2, 0.05, 0.05, 'white', { shine: 0.5 }),
      cap(0.775, 0.28, 10.8, 0.775, 0.28, 12.4, 0.012, 'white'),
      RB(0.55, 0.38, 10, 0.67, 0.44, 10.8, 'black', 0.012, null, { rot: rotZ(-0.3) }),
      RB(0.2, 0.2, 2.6 + 1, 0.5, 0.42, 4.6, 'fabricRed', 0.006),
    ];
  },

  floorLamp() {
    return [
      cyl(0.15, 0.15, 0, 1.2, 0.12, 0.12, 'brass', { shine: 0.8, top: 0.8 }),
      cyl(0.15, 0.15, 1.2, 30, 0.016, 0.016, 'brass', { shine: 1 }),
      cyl(0.15, 0.15, 28, 38, 0.16, 0.16, 'cream', { top: 0.68, tex: fabricTex }),
    ];
  },

  coatRack() {
    const out = [
      cyl(0.175, 0.175, 0, 1.4, 0.14, 0.14, 'woodDark', { top: 0.85 }),
      cyl(0.175, 0.175, 1.4, 37, 0.022, 0.022, 'woodDark'),
      ell(0.175, 0.175, 37.5, 0.035, 0.035, 0.9, 'woodDark'),
    ];
    for (const a of [0.4, 2.0, 3.6, 5.2]) {
      out.push(cap(0.175, 0.175, 33, 0.175 + Math.cos(a) * 0.09, 0.175 + Math.sin(a) * 0.09, 35, 0.011, 'woodDark'));
    }
    // A coat hanging on the front hook and a scarf on the side one.
    out.push(ell(0.18, 0.26, 25, 0.12, 0.075, 8.2, 'fabricGreen', { tex: fabricTex }));
    out.push(ell(0.18, 0.27, 19, 0.13, 0.08, 4.5, 'fabricGreen', { tex: fabricTex }));
    out.push(cap(0.1, 0.24, 32, 0.25, 0.24, 32, 0.035, 'fabricGreen'));
    out.push(cap(0.25, 0.12, 33, 0.27, 0.1, 22, 0.025, 'fabricRed'));
    out.push(cap(0.27, 0.15, 33, 0.29, 0.17, 24, 0.025, 'fabricRed'));
    return out;
  },

  bench() {
    const slats = (f, lx) => (f === 'top' && fr(lx * 8) < 0.06 ? -1 : null);
    const shoe = (x, y, mat, sole = 'white') => [
      RB(x, y, 0, x + 0.085, y + 0.21, 1.2, sole, 0.02),
      RB(x + 0.005, y, 0.8, x + 0.08, y + 0.2, 3, mat, 0.04),
      RB(x + 0.01, y, 2, x + 0.075, y + 0.09, 4.4, mat, 0.035),
    ];
    return [
      RB(0.03, 0.03, 0, 0.09, 0.37, 9.2, 'woodDark', 0.012),
      RB(0.91, 0.03, 0, 0.97, 0.37, 9.2, 'woodDark', 0.012),
      RB(0.09, 0.15, 3.5, 0.91, 0.25, 4.2, 'woodDark', 0.008),
      RB(0, 0, 9, 1.0, 0.4, 11, 'woodDark', 0.02, slats),
      ...shoe(0.16, 0.1, 'black', 'stone'),
      ...shoe(0.27, 0.12, 'black', 'stone'),
      ...shoe(0.5, 0.11, 'fabricBlue'),
      ...shoe(0.61, 0.13, 'fabricBlue'),
      RB(0.6, 0.08, 11, 0.85, 0.3, 11.6, 'fabricGreen', 0.02, fabricTex, { rot: rotZ(0.2) }),
    ];
  },

  boxesTall() {
    const tape = (f, lx, ly, lz, p) => {
      const w = p.y1 - p.y0;
      if (f === 'top' && Math.abs(ly - w / 2) < 0.045) return ['cream', -0.3];
      if (f === 'left' && Math.abs(lx - (p.x1 - p.x0) / 2) < 0.045 && lz > p.z1 - p.z0 - 3) return ['cream', -0.6];
      if (f === 'left' && inRange(lx, 0.08, 0.22) && inRange(lz, 3, 6)) return ['white', -0.4];
      return null;
    };
    return [
      RB(0, 0, 0, 0.6, 0.6, 12, 'cardboard', 0.015, tape),
      RB(0.06, 0.04, 12, 0.54, 0.52, 22, 'cardboard', 0.015, tape, { rot: rotZ(0.05) }),
    ];
  },

  box() {
    const flap = (f, lx, ly) => (f === 'top' && Math.abs(ly - 0.225) < 0.012 ? -1 : f === 'top' && inRange(lx, 0.06, 0.2) && inRange(ly, 0.3, 0.4) ? ['white', -0.3] : null);
    return [RB(0, 0, 0, 0.5, 0.45, 10, 'cardboard', 0.015, flap)];
  },
};

// Rotation for a cushion leaning back (a: tilt toward -y, b: turn around z).
const matTilt = (a, b) => matMul(rotZ(b), rotX(a));
