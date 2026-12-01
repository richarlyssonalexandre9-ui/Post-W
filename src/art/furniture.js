// Furniture models, built from boxes (see raster.js). Authored with the front facing +y,
// relative to the footprint corner. Texture callbacks get authoring-frame faces:
// 'left' is the front (+y) face, 'right' is the +x side face.

import { box as B, rasterize, translate, swapXY } from './raster.js';
import { hash3 } from './pixels.js';

const inRange = (v, a, b) => v >= a && v < b;

const MODELS = {
  bed() {
    const head = (f, lx, ly, lz) => (f === 'left' && lz > 8 && lz < 17 && lx > 0.1 && lx < 1.3 ? 1 : null);
    const pillow = (f) => (f === 'top' ? 1 : null);
    const blanket = (f, lx, ly) => {
      if (f === 'top' && ly < 0.15) return ['white', 0];
      if (f === 'top' && ly < 0.2) return ['white', -1];
      if (f === 'top' && inRange(ly, 1.0, 1.08)) return 1;
      return null;
    };
    return [
      B(0, 0, 0, 1.4, 2.0, 5, 'woodDark'),
      B(0, 0, 0, 1.4, 0.12, 20, 'woodDark', head),
      B(0.05, 0.12, 5, 1.35, 1.95, 9, 'white'),
      B(0.12, 0.18, 9, 0.64, 0.5, 12, 'white', pillow),
      B(0.76, 0.18, 9, 1.28, 0.5, 12, 'white', pillow),
      B(0.02, 0.66, 4, 1.38, 1.98, 10, 'fabricBlue', blanket),
    ];
  },

  nightstand() {
    const drawer = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 6, 7)) return -1;
      if (Math.abs(lx - 0.25) < 0.04 && inRange(lz, 8.5, 10)) return 'metal';
      return null;
    };
    return [
      B(0, 0, 0, 0.5, 0.45, 12, 'woodDark', drawer),
      B(0.18, 0.14, 12, 0.32, 0.28, 14, 'metal'),
      B(0.22, 0.18, 14, 0.28, 0.24, 18, 'metal'),
      B(0.1, 0.06, 18, 0.4, 0.36, 25, 'cream'),
    ];
  },

  wardrobe() {
    const doors = (f, lx, ly, lz) => {
      if (f !== 'left' || lz < 2) return null;
      if (inRange(lx, 0.48, 0.52)) return -1;
      if ((Math.abs(lx - 0.42) < 0.035 || Math.abs(lx - 0.58) < 0.035) && inRange(lz, 19, 22)) return 'metal';
      for (const [a, b] of [[0.08, 0.4], [0.6, 0.92]]) {
        const onX = Math.abs(lx - a) < 0.035 || Math.abs(lx - b) < 0.035;
        if ((onX && inRange(lz, 6, 36)) || ((inRange(lz, 6, 7) || inRange(lz, 35, 36)) && inRange(lx, a, b))) return -1;
      }
      return null;
    };
    return [
      B(0, 0, 0, 1.0, 0.55, 2, 'woodDark'),
      B(0, 0, 2, 1.0, 0.55, 40, 'woodLight', doors),
      B(0, 0, 40, 1.0, 0.55, 42, 'woodDark'),
    ];
  },

  desk() {
    const drawers = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (inRange(lz, 4.5, 5.5) || inRange(lz, 8.5, 9.5)) return -1;
      if (Math.abs(lx - 0.2) < 0.04 && (inRange(lz, 2, 3) || inRange(lz, 6.5, 7.5) || inRange(lz, 10.5, 11.5))) return 'metal';
      return null;
    };
    const screen = (f, lx, ly, lz) => {
      if (f !== 'left') return null;
      if (lx < 0.06 || lx > 0.54 || lz < 1 || lz >= 11) return null;
      if (inRange(lz, 8, 9) && inRange(lx, 0.1, 0.3)) return ['screen', 2];
      if ((inRange(lz, 5, 6) || inRange(lz, 3, 4)) && inRange(lx, 0.1, 0.45)) return ['screen', 1];
      return ['screen', lz > 6 ? 0 : -1];
    };
    return [
      B(0.04, 0.04, 0, 0.1, 0.1, 13, 'woodLight'),
      B(0.04, 0.5, 0, 0.1, 0.56, 13, 'woodLight'),
      B(0.95, 0.04, 0, 1.36, 0.56, 13, 'woodLight', drawers),
      B(0, 0, 13, 1.4, 0.6, 15, 'woodLight'),
      B(0.5, 0.12, 15, 0.7, 0.24, 16, 'black'),
      B(0.57, 0.14, 16, 0.63, 0.2, 20, 'black'),
      B(0.3, 0.15, 19, 0.9, 0.2, 31, 'black', screen),
      B(0.42, 0.32, 15, 0.86, 0.44, 16, 'metal'),
      B(1.1, 0.3, 15, 1.19, 0.39, 19, 'fabricRed'),
    ];
  },

  deskChair() {
    return [
      B(0.08, 0.08, 0, 0.37, 0.37, 1.5, 'metal'),
      B(0.19, 0.19, 1.5, 0.26, 0.26, 9, 'metal'),
      B(0.02, 0.02, 9, 0.43, 0.43, 11, 'black'),
      B(0.04, 0.37, 11, 0.41, 0.44, 25, 'black'),
    ];
  },

  plant() {
    const leaves = (f, lx, ly, lz) => {
      const n = hash3(Math.floor(lx * 24), Math.floor(ly * 24), Math.floor(lz / 2));
      return n > 0.7 ? 1 : n < 0.2 ? -1 : null;
    };
    return [
      B(0.08, 0.08, 0, 0.32, 0.32, 8, 'terracotta'),
      B(0.03, 0.03, 8, 0.37, 0.37, 15, 'plant', leaves),
      B(0.08, 0.08, 15, 0.32, 0.32, 21, 'plant', leaves),
      B(0.15, 0.15, 21, 0.25, 0.25, 25, 'plant', leaves),
    ];
  },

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

  consoleTable() {
    return [
      B(0.03, 0.03, 0, 0.09, 0.09, 12, 'woodDark'),
      B(0.81, 0.03, 0, 0.87, 0.09, 12, 'woodDark'),
      B(0.03, 0.26, 0, 0.09, 0.32, 12, 'woodDark'),
      B(0.81, 0.26, 0, 0.87, 0.32, 12, 'woodDark'),
      B(0, 0, 12, 0.9, 0.35, 14, 'woodDark'),
      B(0.14, 0.08, 14, 0.44, 0.27, 16, 'fabricRed'),
      B(0.6, 0.1, 14, 0.72, 0.22, 22, 'terracotta'),
      B(0.58, 0.08, 22, 0.74, 0.24, 26, 'plant'),
    ];
  },

  railing() {
    const boxes = [B(0, 0, 14, 3.0, 0.1, 16.5, 'woodDark'), B(0, 0, 0, 0.1, 0.1, 19, 'woodDark')];
    for (let k = 1; k <= 6; k++) {
      const x = k * 0.48;
      boxes.push(B(x, 0.02, 0, x + 0.06, 0.08, 14, 'woodDark'));
    }
    return boxes;
  },

  boxesTall() {
    const tape = (f, lx, ly, lz, b) => {
      const w = b.y1 - b.y0;
      return f === 'top' && Math.abs(ly - w / 2) < 0.05 ? 1 : null;
    };
    return [
      B(0, 0, 0, 0.6, 0.6, 12, 'cardboard', tape),
      B(0.06, 0.04, 12, 0.54, 0.52, 22, 'cardboard', tape),
    ];
  },

  box() {
    const tape = (f, lx, ly) => (f === 'top' && Math.abs(ly - 0.225) < 0.05 ? 1 : null);
    return [B(0, 0, 0, 0.5, 0.45, 10, 'cardboard', tape)];
  },

  shelf() {
    const boxes = [
      B(0, 0, 0, 1.4, 0.04, 32, 'woodDark', () => -1),
      B(0, 0, 0, 0.05, 0.4, 32, 'woodDark'),
      B(1.35, 0, 0, 1.4, 0.4, 32, 'woodDark'),
    ];
    for (const z of [0, 10, 20, 30]) boxes.push(B(0.05, 0.04, z, 1.35, 0.4, z + 2, 'woodDark'));
    const bookColors = ['fabricRed', 'fabricBlue', 'fabricGreen', 'cream', 'fabricBlue', 'fabricRed', 'cardboard'];
    let x = 0.1;
    bookColors.forEach((c, k) => {
      const h = 6 + (k % 3);
      boxes.push(B(x, 0.08, 2, x + 0.07, 0.34, 2 + h, c));
      x += 0.08;
    });
    boxes.push(B(0.8, 0.1, 2, 1.25, 0.34, 6, 'metal'));
    boxes.push(B(0.12, 0.06, 12, 0.55, 0.36, 19, 'cardboard'));
    boxes.push(B(0.8, 0.1, 12, 1.2, 0.34, 16, 'metal'));
    boxes.push(B(0.2, 0.12, 22, 0.36, 0.28, 28, 'metal'));
    boxes.push(B(0.45, 0.12, 22, 0.61, 0.28, 28, 'metal'));
    boxes.push(B(0.85, 0.08, 22, 1.25, 0.32, 24, 'fabricBlue'));
    return boxes;
  },

  armchair() {
    const cushion = (f) => (f === 'top' ? 1 : null);
    return [
      B(0, 0, 0, 0.8, 0.75, 8, 'fabricGreen'),
      B(0, 0, 8, 0.8, 0.2, 24, 'fabricGreen'),
      B(0, 0.2, 8, 0.14, 0.75, 15, 'fabricGreen'),
      B(0.66, 0.2, 8, 0.8, 0.75, 15, 'fabricGreen'),
      B(0.14, 0.2, 8, 0.66, 0.72, 10, 'fabricGreen', cushion),
    ];
  },
};

// Builds the sprite of one placed object, rasterized at its exact world position.
export function buildObjectSprite(obj) {
  const model = MODELS[obj.model];
  if (!model) throw new Error('Unknown model: ' + obj.model);
  let boxes = model();
  if (obj.front === 'x') boxes = boxes.map(swapXY);
  boxes = translate(boxes, obj.x0, obj.y0);
  obj.z1 = Math.max(...boxes.map((b) => b.z1));
  return rasterize(boxes);
}
