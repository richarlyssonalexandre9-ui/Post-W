// Stairs and railings.
// Conventions: see src/art/furniture.js. Units: x, y in tiles, z in model px.

import { box as B, ell, cyl, cap } from '../geom.js';
import { RB } from './helpers.js';

const newel = (x, y, h) => [
  RB(x - 0.065, y - 0.065, 0, x + 0.065, y + 0.065, h, 'woodDark', 0.015),
  RB(x - 0.08, y - 0.08, h - 0.5, x + 0.08, y + 0.08, h + 1.2, 'woodDark', 0.02),
  ell(x, y, h + 2.4, 0.05, 0.05, 1.3, 'woodDark', { shine: 0.5 }),
];

export const STAIR_MODELS = {
  railing() {
    const out = [RB(0, 0.005, 15, 3.0, 0.095, 17, 'woodDark', 0.035, null, { shine: 0.4 })];
    for (let k = 1; k <= 11; k++) out.push(cyl(k * 0.25, 0.05, 0, 15, 0.017, 0.017, 'white'));
    out.push(...newel(0.065, 0.05, 18));
    return out;
  },

  // Staircase going up toward -y (bottom step at the front). Footprint 2 x 3.
  stairsUp() {
    const n = 12;
    const L = 3 / n;
    const H = 56 / n;
    const step = (f) => {
      if (f === 'left') return 'white'; // riser
      if (f === 'right') return 'paintCream'; // side of the staircase
      return null;
    };
    const tread = (f, lx, ly, lz, p) => (f === 'top' && ly > p.y1 - p.y0 - 0.05 ? 0.7 : null);
    const out = [];
    for (let i = 0; i < n; i++) {
      const y1 = 3 - i * L;
      const z = (i + 1) * H;
      out.push(B(0, y1 - L, 0, 2, y1, z - 1.2, 'white', step));
      out.push(RB(0, y1 - L, z - 1.3, 2, y1 + 0.035, z, 'floorWood', 0.012, tread));
      out.push(cyl(0.065, y1 - L / 2, z, z + 15, 0.016, 0.016, 'white'));
    }
    // Handrail following the nosings, from the newel post up to the floor above.
    const zAt = (y) => ((3 - y) / L + 1) * H + 15;
    out.push(cap(0.065, 2.9, zAt(2.9), 0.065, 0, zAt(0), 0.035, 'woodDark', { shine: 0.4 }));
    out.push(...newel(0.065, 2.92, H + 18));
    return out;
  },
};
