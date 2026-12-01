// Furniture models for the kitchen and bathrooms.
// Conventions: see src/art/furniture.js.

import { box as B } from '../raster.js';
import { inRange, cabinetFronts } from './helpers.js';

export const KITCHEN_BATH_MODELS = {
  shower() {
    const glass = (f, lx, ly, lz) => ((lx * 16 + ly * 16 + lz) % 13 < 1.5 ? 2 : null);
    return [
      B(0, 0, 0, 1, 1, 2, 'white'),
      B(0.45, 0.0, 22, 0.52, 0.05, 31, 'metal'),
      B(0.4, 0.02, 30, 0.58, 0.14, 32, 'metal'),
      B(0.97, 0, 2, 1, 0.97, 40, 'glass', glass, 0.35),
      B(0, 0.97, 2, 0.97, 1, 40, 'glass', glass, 0.35),
      B(0.96, 0.96, 0, 1, 1, 41, 'metal'),
      B(0, 0.97, 40, 0.96, 1, 41, 'metal'),
      B(0.97, 0, 40, 1, 0.96, 41, 'metal'),
    ];
  },

  sink() {
    const cabinet = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lx, 0.34, 0.36)) return -1;
      if ((Math.abs(lx - 0.3) < 0.03 || Math.abs(lx - 0.4) < 0.03) && inRange(lz, 9, 11)) return 'metal';
      return null;
    };
    const basin = (f, lx, ly) => {
      if (f !== 'top') return null;
      const dx = (lx - 0.35) / 0.22;
      const dy = (ly - 0.25) / 0.13;
      return dx * dx + dy * dy < 1 ? -2 : null;
    };
    const mirror = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (lx < 1 / 16 || lx > 0.5 - 1 / 16 || lz < 1 || lz >= 15) return 'white';
      return (lx * 16 + lz) % 12 < 2 ? 2 : 0;
    };
    return [
      B(0, 0, 0, 0.7, 0.45, 14, 'woodLight', cabinet),
      B(0, 0, 14, 0.7, 0.45, 16, 'white', basin),
      B(0.32, 0.04, 16, 0.38, 0.1, 20, 'metal'),
      B(0.32, 0.1, 19, 0.38, 0.17, 20, 'metal'),
      B(0.1, 0, 24, 0.6, 0.03, 40, 'glass', mirror),
    ];
  },

  toilet() {
    return [
      B(0.04, 0, 0, 0.41, 0.16, 20, 'white'),
      B(0.02, 0, 20, 0.43, 0.18, 21.5, 'white'),
      B(0.08, 0.14, 0, 0.37, 0.56, 8, 'white'),
      B(0.06, 0.14, 8, 0.39, 0.58, 9.5, 'white', (f) => (f === 'top' ? 1 : null)),
    ];
  },

  basket() {
    const wicker = (f, lx, ly, lz) => (f !== 'top' && Math.floor(lz) % 3 === 0 ? -1 : null);
    return [
      B(0, 0, 0, 0.35, 0.35, 11, 'woodLight', wicker),
      B(0.04, 0.04, 11, 0.31, 0.31, 12.5, 'fabricBlue'),
    ];
  },

  fridge() {
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 28, 29)) return -2;
      if (Math.abs(lx - 0.62) < 0.035 && (inRange(lz, 30, 37) || inRange(lz, 16, 26))) return 'metal';
      return null;
    };
    return [B(0, 0, 0, 0.75, 0.7, 42, 'white', doors)];
  },

  counter() {
    return [
      B(0, 0, 0, 1.0, 0.6, 13, 'woodLight', cabinetFronts),
      B(0, 0, 13, 1.0, 0.6, 15, 'metal'),
      B(0.15, 0.1, 15, 0.45, 0.32, 16, 'woodLight'),
      B(0.62, 0.12, 15, 0.78, 0.28, 20, 'metal'),
    ];
  },

  stove() {
    const oven = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 11.5, 12.5) && inRange(lx, 0.15, 0.65)) return 'metal';
      if (inRange(lz, 3, 10) && inRange(lx, 0.12, 0.68)) return ['black', 0];
      if (inRange(lz, 13, 14.5) && [0.2, 0.4, 0.6].some((c) => Math.abs(lx - c) < 0.035)) return 'black';
      return null;
    };
    const burners = (f, lx, ly) => {
      if (f !== 'top') return null;
      for (const [cx, cy] of [[0.22, 0.18], [0.58, 0.18], [0.22, 0.42], [0.58, 0.42]]) {
        const d = Math.hypot(lx - cx, ly - cy);
        if (d < 0.11 && d > 0.06) return ['metal', -1];
      }
      return null;
    };
    return [
      B(0, 0, 0, 0.8, 0.6, 15, 'white', oven),
      B(0, 0, 15, 0.8, 0.6, 16, 'black', burners),
      B(0.1, 0.06, 16, 0.34, 0.3, 21, 'metal'),
    ];
  },

  kitchenSink() {
    const basin = (f, lx, ly) => (f === 'top' && inRange(lx, 0.25, 0.75) && inRange(ly, 0.12, 0.48) ? -2 : null);
    return [
      B(0, 0, 0, 1.0, 0.6, 13, 'woodLight', cabinetFronts),
      B(0, 0, 13, 1.0, 0.6, 15, 'metal', basin),
      B(0.47, 0.03, 15, 0.53, 0.09, 21, 'metal'),
      B(0.47, 0.09, 20, 0.53, 0.2, 21, 'metal'),
    ];
  },

  kitchenTable() {
    return [
      B(0.05, 0.05, 0, 0.11, 0.11, 13, 'woodLight'),
      B(1.09, 0.05, 0, 1.15, 0.11, 13, 'woodLight'),
      B(0.05, 0.69, 0, 0.11, 0.75, 13, 'woodLight'),
      B(1.09, 0.69, 0, 1.15, 0.75, 13, 'woodLight'),
      B(0, 0, 13, 1.2, 0.8, 15, 'woodLight'),
      B(0.45, 0.25, 15, 0.75, 0.55, 17, 'white'),
      B(0.5, 0.3, 17, 0.62, 0.42, 19, 'fabricRed'),
      B(0.6, 0.38, 17, 0.7, 0.5, 19, 'plant'),
    ];
  },

  chair() {
    return [
      B(0.03, 0.03, 0, 0.08, 0.08, 9, 'woodLight'),
      B(0.37, 0.03, 0, 0.42, 0.08, 9, 'woodLight'),
      B(0.03, 0.37, 0, 0.08, 0.42, 9, 'woodLight'),
      B(0.37, 0.37, 0, 0.42, 0.42, 9, 'woodLight'),
      B(0, 0, 9, 0.45, 0.45, 11, 'woodLight'),
      B(0.02, 0, 11, 0.43, 0.06, 24, 'woodLight', (f, lx, ly, lz) => (inRange(lz, 17, 18) ? -1 : null)),
    ];
  },
};
