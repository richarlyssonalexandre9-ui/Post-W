// Player sprite: a small box-built figure (placeholder look; the protagonist's
// appearance is not defined yet). 4 facings x (idle + 4 walk frames).
// Authoring frame: x = side, y = forward.

import { box as B, rasterize } from './raster.js';

export const FACINGS = ['SE', 'SW', 'NE', 'NW'];
export const WALK_FRAMES = 4;

function orient(b, facing) {
  switch (facing) {
    case 'SE': return { ...b, x0: b.y0, x1: b.y1, y0: b.x0, y1: b.x1 }; // forward = +x
    case 'NE': return { ...b, y0: -b.y1, y1: -b.y0 }; // forward = -y
    case 'NW': return { ...b, x0: -b.y1, x1: -b.y0, y0: b.x0, y1: b.x1 }; // forward = -x
    case 'SW':
    default: return b; // forward = +y
  }
}

function model(facing, frame) {
  const walking = frame >= 0;
  const lf = walking ? [0.07, 0, -0.07, 0][frame] : 0; // leg swing
  const bob = walking && (frame === 1 || frame === 3) ? 1 : 0;
  const arm = -lf * 0.7;
  const front = facing === 'SW' ? 'left' : facing === 'SE' ? 'right' : null;

  const face = (f, lx, ly, lz) => {
    if (f !== front) return null;
    const u = f === 'left' ? lx : ly;
    if (lz >= 4 && lz < 5.5 && (Math.abs(u - 0.05) < 0.032 || Math.abs(u - 0.15) < 0.032)) return ['hair', 0];
    return null;
  };
  const sole = (f, lx, ly, lz) => (f !== 'top' && lz < 0.8 ? 'black' : null);

  const bx = [
    // Shoes and legs
    B(-0.1, -0.05 + lf, 0, -0.02, 0.08 + lf, 2, 'shoe', sole),
    B(0.02, -0.05 - lf, 0, 0.1, 0.08 - lf, 2, 'shoe', sole),
    B(-0.1, -0.045 + lf, 2, -0.02, 0.045 + lf, 11 + bob, 'jeans'),
    B(0.02, -0.045 - lf, 2, 0.1, 0.045 - lf, 11 + bob, 'jeans'),
    B(-0.1, -0.05, 10 + bob, 0.1, 0.05, 13 + bob, 'jeans'),
    // Torso
    B(-0.115, -0.065, 13 + bob, 0.115, 0.065, 22 + bob, 'shirt'),
    // Arms (sleeve + forearm)
    B(-0.17, -0.035 + arm, 18 + bob, -0.115, 0.035 + arm, 22 + bob, 'shirt'),
    B(-0.165, -0.03 + arm, 12 + bob, -0.115, 0.03 + arm, 18 + bob, 'skin'),
    B(0.115, -0.035 - arm, 18 + bob, 0.17, 0.035 - arm, 22 + bob, 'shirt'),
    B(0.115, -0.03 - arm, 12 + bob, 0.165, 0.03 - arm, 18 + bob, 'skin'),
    // Neck, head, hair
    B(-0.035, -0.03, 22 + bob, 0.035, 0.03, 23 + bob, 'skin'),
    B(-0.1, -0.09, 23 + bob, 0.1, 0.1, 31 + bob, 'skin', face),
    B(-0.11, -0.11, 25 + bob, 0.11, 0.02, 32 + bob, 'hair'),
    B(-0.11, -0.11, 30 + bob, 0.11, 0.11, 32 + bob, 'hair'),
  ];
  return bx.map((b) => orient(b, facing));
}

const frames = new Map();

export function buildCharacterFrames() {
  for (const facing of FACINGS) {
    frames.set(`${facing}|idle`, rasterize(model(facing, -1)));
    for (let f = 0; f < WALK_FRAMES; f++) frames.set(`${facing}|${f}`, rasterize(model(facing, f)));
  }
}

export function characterFrame(facing, frame) {
  return frames.get(`${facing}|${frame < 0 ? 'idle' : frame}`);
}
