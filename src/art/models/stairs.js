// Stairs and railings.
// Conventions: see src/art/furniture.js.

import { box as B } from '../raster.js';

export const STAIR_MODELS = {
  railing() {
    const boxes = [B(0, 0, 14, 3.0, 0.1, 16.5, 'woodDark'), B(0, 0, 0, 0.1, 0.1, 19, 'woodDark')];
    for (let k = 1; k <= 6; k++) {
      const x = k * 0.48;
      boxes.push(B(x, 0.02, 0, x + 0.06, 0.08, 14, 'woodDark'));
    }
    return boxes;
  },

  // Staircase going up toward -y (bottom step at the front). Footprint 2 x 3.
  stairsUp() {
    const n = 12;
    const L = 3 / n;
    const H = 56 / n;
    const step = (f, lx, ly, lz, b) => {
      if (f === 'left') return 'white'; // riser
      if (f === 'right') return 'paintCream'; // side against the wall
      if (ly > b.y1 - b.y0 - 1 / 16) return 1; // nosing
      return null;
    };
    const boxes = [];
    for (let i = 0; i < n; i++) {
      const y1 = 3 - i * L;
      const z = (i + 1) * H;
      boxes.push(B(0, y1 - L, 0, 2, y1, z, 'floorWood', step));
      boxes.push(B(0, y1 - L, z + 14, 0.1, y1, z + 16, 'woodDark')); // handrail
      if (i % 2 === 0) boxes.push(B(0.02, y1 - L / 2 - 0.03, z, 0.08, y1 - L / 2 + 0.03, z + 14, 'woodDark'));
    }
    boxes.push(B(0, 2.88, 0, 0.12, 3.0, H + 19, 'woodDark')); // newel post
    return boxes;
  },
};
