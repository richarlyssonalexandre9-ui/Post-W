// Furniture models for the kitchen and bathrooms.
// Conventions: see src/art/furniture.js. Units: x, y in tiles, z in model px.

import { box as B, ell, cyl, cap } from '../geom.js';
import { RB, legs, knob, inRange, fr, noiseAt, cabinetFronts, fabricTex } from './helpers.js';

const speckle = (f, lx, ly, lz, p, hit) => {
  const n = noiseAt(hit, 70);
  return n > 0.86 ? 0.7 : n < 0.1 ? -0.7 : null;
};

// Worktop over base cabinets (x0..x1 wide, depth 0.6).
const worktop = (w, tex = speckle) => [
  RB(0.03, 0.06, 0, w - 0.03, 0.54, 1.2, 'woodDark', 0.01),
  RB(0.01, 0.02, 1, w - 0.01, 0.57, 13, 'woodLight', 0.012, cabinetFronts),
  RB(0, 0, 13, w, 0.6, 14.6, 'stone', 0.015, tex),
];

export const KITCHEN_BATH_MODELS = {
  shower() {
    const glass = (f, lx, ly, lz) => ((lx * 16 + ly * 16 + lz) % 15 < 1.6 ? 2 : null);
    const tray = (f, lx, ly) => (f === 'top' && Math.hypot(lx - 0.5, ly - 0.5) < 0.05 ? ['metal', 0] : null);
    return [
      RB(0, 0, 0, 1, 1, 2, 'white', 0.02, tray),
      cap(0.5, 0.025, 8, 0.5, 0.025, 33, 0.014, 'metal', { shine: 1 }),
      cap(0.5, 0.025, 33, 0.5, 0.14, 33, 0.014, 'metal', { shine: 1 }),
      cyl(0.5, 0.15, 31.5, 33, 0.07, 0.07, 'metal', { shine: 1, top: 0.6 }),
      cyl(0.5, 0.04, 15, 16.5, 0.04, 0.04, 'metal', { shine: 1 }),
      B(0.97, 0, 2, 0.99, 0.97, 40, 'glass', glass, 0.35),
      B(0, 0.97, 2, 0.97, 0.99, 40, 'glass', glass, 0.35),
      cap(0.98, 0.98, 0.5, 0.98, 0.98, 40.5, 0.018, 'metal', { shine: 1 }),
      cap(0.02, 0.98, 40.5, 0.98, 0.98, 40.5, 0.015, 'metal', { shine: 1 }),
      cap(0.98, 0.02, 40.5, 0.98, 0.98, 40.5, 0.015, 'metal', { shine: 1 }),
      RB(0.1, 0.04, 2, 0.24, 0.14, 7, 'fabricBlue', 0.02, null, { shine: 0.6 }),
    ];
  },

  sink() {
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lx, 0.345, 0.355)) return -1.2;
      return null;
    };
    const basin = (f, lx, ly, lz, p, hit) => {
      if (f !== 'top') return null;
      const dx = (lx - 0.35) / 0.22;
      const dy = (ly - 0.25) / 0.14;
      const d = dx * dx + dy * dy;
      if (d < 0.08) return ['metal', 0];
      if (d < 1) return dy < 0 ? -1.2 : -0.4;
      return null;
    };
    const mirror = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      return (lx * 16 + lz) % 14 < 2 ? 1.6 : (lx * 16 + lz) % 14 < 3 ? 0.8 : 0;
    };
    return [
      RB(0.02, 0.04, 0, 0.68, 0.43, 1.2, 'woodDark', 0.01),
      RB(0.01, 0.02, 1, 0.69, 0.44, 14, 'woodLight', 0.012, doors),
      knob(0.31, 0.445, 11, 'metal', 0.016),
      knob(0.39, 0.445, 11, 'metal', 0.016),
      RB(0, 0, 14, 0.7, 0.45, 16, 'white', 0.02, basin),
      cyl(0.35, 0.05, 16, 19.5, 0.022, 0.022, 'metal', { shine: 1 }),
      cap(0.35, 0.05, 19.5, 0.35, 0.15, 19.5, 0.016, 'metal', { shine: 1 }),
      cap(0.44, 0.05, 16.4, 0.44, 0.05, 18, 0.014, 'metal', { shine: 1 }),
      cyl(0.58, 0.12, 16, 19, 0.035, 0.035, 'fabricGreen', { shine: 0.8 }),
      cyl(0.12, 0.1, 16, 18.6, 0.03, 0.03, 'white', { shine: 0.5 }),
      cap(0.12, 0.1, 18, 0.11, 0.09, 21.5, 0.008, 'fabricBlue'),
      RB(0.06, 0, 23.5, 0.64, 0.035, 40.5, 'white', 0.012),
      B(0.09, 0.035, 25, 0.61, 0.04, 39, 'glass', mirror),
    ];
  },

  toilet() {
    return [
      RB(0.05, 0, 9, 0.4, 0.16, 20, 'white', 0.025),
      RB(0.03, 0, 20, 0.42, 0.18, 21.6, 'white', 0.02),
      knob(0.225, 0.09, 21.8, 'metal', 0.025),
      cyl(0.225, 0.37, 0, 8, 0.12, 0.15, 'white', { top: 1.25 }),
      cyl(0.225, 0.22, 0, 9, 0.12, 0.1, 'white', { top: 1.2 }),
      cyl(0.225, 0.38, 8, 9.4, 0.155, 0.2, 'white', { shine: 0.6 }),
      ell(0.225, 0.39, 9.4, 0.14, 0.18, 0.5, 'white'),
    ];
  },

  basket() {
    const wicker = (f, lx, ly, lz, p, hit) => {
      const a = Math.atan2(hit.n[1], hit.n[0]);
      const row = Math.floor(lz / 1.5);
      return fr(a * 3 + row * 0.5) < 0.3 ? -0.8 : fr(lz / 1.5) < 0.2 ? -0.5 : null;
    };
    return [
      cyl(0.175, 0.175, 0, 11, 0.13, 0.13, 'woodLight', { top: 1.15, tex: wicker }),
      ell(0.15, 0.17, 11.4, 0.1, 0.09, 2.4, 'fabricBlue', { tex: fabricTex }),
      ell(0.22, 0.2, 11.8, 0.08, 0.07, 2.4, 'cream', { tex: fabricTex }),
      cap(0.08, 0.2, 12, 0.02, 0.24, 6, 0.03, 'fabricRed'),
    ];
  },

  fridge() {
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 27.6, 28.4)) return -1.5;
      return null;
    };
    return [
      RB(0.03, 0.04, 0, 0.72, 0.66, 1.5, 'black', 0.01),
      RB(0.01, 0, 1, 0.74, 0.7, 42, 'white', 0.035, doors),
      cap(0.64, 0.715, 30, 0.64, 0.715, 37, 0.016, 'metal', { shine: 1 }),
      cap(0.64, 0.715, 17, 0.64, 0.715, 26, 0.016, 'metal', { shine: 1 }),
      RB(0.12, 0.69, 33, 0.2, 0.71, 35, 'fabricRed', 0.006),
      RB(0.26, 0.69, 31, 0.32, 0.71, 33.5, 'paintYellow', 0.006),
      RB(0.15, 0.69, 22, 0.24, 0.71, 24, 'fabricBlue', 0.006),
    ];
  },

  counter() {
    return [
      ...worktop(1.0),
      RB(0.12, 0.1, 14.6, 0.46, 0.34, 15.4, 'woodLight', 0.02),
      ell(0.28, 0.22, 15.6, 0.05, 0.03, 0.5, 'fruitYellow'),
      RB(0.6, 0.12, 14.6, 0.84, 0.3, 19, 'metal', 0.04, (f, lx, ly) => (f === 'top' && (Math.abs(ly - 0.06) < 0.015 || Math.abs(ly - 0.12) < 0.015) && inRange(lx, 0.04, 0.2) ? ['black', 0] : null), { shine: 0.8 }),
      cap(0.86, 0.21, 16, 0.88, 0.21, 16, 0.012, 'black'),
    ];
  },

  stove() {
    const oven = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 11.3, 11.9) && inRange(lx, 0.14, 0.66)) return ['metal', 1];
      if (inRange(lz, 3, 10) && inRange(lx, 0.12, 0.68)) return ['black', inRange(lz, 8.5, 10) ? 1 : 0];
      if (inRange(lz, 2.4, 10.6) && inRange(lx, 0.1, 0.7)) return -0.8;
      return null;
    };
    const burners = (f, lx, ly) => {
      if (f !== 'top') return null;
      for (const [cx, cy] of [[0.22, 0.2], [0.58, 0.2], [0.22, 0.44], [0.58, 0.44]]) {
        const d = Math.hypot(lx - cx, ly - cy);
        if (d < 0.11 && d > 0.085) return ['metal', 0];
        if (d < 0.06 && d > 0.04) return ['metal', -0.5];
      }
      return null;
    };
    const out = [
      RB(0.03, 0.05, 0, 0.77, 0.56, 1.2, 'black', 0.01),
      RB(0.005, 0.01, 1, 0.795, 0.6, 15, 'white', 0.015, oven),
      B(0.01, 0.01, 15, 0.79, 0.6, 15.8, 'black', burners),
      RB(0, 0, 15.6, 0.8, 0.08, 20, 'white', 0.015),
    ];
    for (const x of [0.16, 0.32, 0.48, 0.64]) out.push(ell(x, 0.09, 17.8, 0.025, 0.02, 0.6, 'black'));
    // A pot on the back-left burner.
    out.push(cyl(0.22, 0.2, 15.8, 19.8, 0.1, 0.1, 'metal', { shine: 0.9 }));
    out.push(ell(0.22, 0.2, 19.8, 0.1, 0.1, 1, 'metal', { shine: 0.9 }));
    out.push(ell(0.22, 0.2, 21, 0.02, 0.02, 0.5, 'black'));
    out.push(cap(0.32, 0.2, 18.8, 0.42, 0.2, 18.8, 0.012, 'black'));
    return out;
  },

  kitchenSink() {
    const basin = (f, lx, ly, lz, p, hit) => {
      if (f !== 'top' || !inRange(lx, 0.25, 0.75) || !inRange(ly, 0.14, 0.48)) return speckle(f, lx, ly, lz, p, hit);
      if (lx < 0.27 || ly < 0.17) return ['metal', -1.4];
      if (Math.hypot(lx - 0.5, ly - 0.34) < 0.03) return ['black', 0];
      return ['metal', -0.4];
    };
    return [
      ...worktop(1.0, basin),
      cyl(0.5, 0.06, 14.6, 22, 0.022, 0.022, 'metal', { shine: 1 }),
      cap(0.5, 0.06, 22, 0.5, 0.22, 22, 0.017, 'metal', { shine: 1 }),
      cap(0.5, 0.22, 22, 0.5, 0.22, 20.5, 0.014, 'metal', { shine: 1 }),
      cap(0.58, 0.06, 15, 0.58, 0.06, 17, 0.014, 'metal', { shine: 1 }),
      cyl(0.86, 0.12, 14.6, 18.6, 0.035, 0.035, 'fabricGreen', { shine: 0.8 }),
      cap(0.86, 0.12, 18.6, 0.86, 0.12, 19.6, 0.012, 'white'),
      RB(0.08, 0.18, 14.6, 0.2, 0.4, 15.2, 'fabricBlue', 0.01, fabricTex),
    ];
  },

  kitchenTable() {
    const cloth = (f, lx, ly) => (f === 'top' && (fr(lx * 6) < 0.5) !== (fr(ly * 6) < 0.5) ? -0.7 : null);
    return [
      ...legs(0, 0, 1.2, 0.8, 13, 'woodLight', { inset: 0.08, r: 0.03, top: 1.25 }),
      RB(0.05, 0.05, 11, 1.15, 0.75, 13, 'woodLight', 0.01),
      RB(0, 0, 13, 1.2, 0.8, 14.8, 'woodLight', 0.03),
      RB(0.4, 0.06, 14.8, 0.8, 0.74, 15.1, 'fabricRed', 0.005, cloth),
      cyl(0.6, 0.4, 15.1, 16.8, 0.12, 0.12, 'white', { top: 1.4, shine: 0.6 }),
      ell(0.56, 0.37, 17.6, 0.05, 0.05, 0.8, 'fabricRed', { shine: 0.8 }),
      ell(0.65, 0.39, 17.5, 0.045, 0.045, 0.75, 'leafLight', { shine: 0.8 }),
      ell(0.6, 0.46, 17.4, 0.08, 0.035, 0.6, 'fruitYellow', { shine: 0.6 }),
      cyl(0.2, 0.25, 14.8, 17.8, 0.04, 0.04, 'glass', { alpha: 0.5 }),
    ];
  },

  chair() {
    const out = [
      ...legs(0, 0, 0.45, 0.45, 9, 'woodLight', { inset: 0.05, r: 0.022 }),
      RB(0, 0.01, 9, 0.45, 0.45, 10.8, 'woodLight', 0.02),
      RB(0.06, 0.06, 10.8, 0.39, 0.4, 11.4, 'fabricGreen', 0.03, fabricTex),
      cap(0.05, 0.04, 10.8, 0.05, 0.02, 24, 0.022, 'woodLight'),
      cap(0.4, 0.04, 10.8, 0.4, 0.02, 24, 0.022, 'woodLight'),
      RB(0.03, 0.0, 20.5, 0.42, 0.05, 24.5, 'woodLight', 0.018),
    ];
    for (const x of [0.15, 0.225, 0.3]) out.push(cap(x, 0.03, 11, x, 0.025, 20.5, 0.012, 'woodLight'));
    return out;
  },
};
