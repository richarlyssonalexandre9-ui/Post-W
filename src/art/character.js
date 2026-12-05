// The player sprite: the person model (person/body.js, head.js, hair.js) with the look
// chosen in the character creator, in 8 facings, with idle, walk and run animations.
// Frames are rasterized on demand and cached until the appearance changes.

import { rasterize } from './raster.js';
import { bodyPrims, personColors, pose } from './person/body.js';
import { headPrims } from './person/head.js';
import { hairPrims } from './person/hair.js';
import { FACING_DIR } from '../engine/iso.js';
import { defaultAppearance } from '../data/appearance.js';

export const WALK_FRAMES = 6;

let appearance = defaultAppearance('male');
let colors = personColors(appearance);
const cache = new Map();

export function setCharacterAppearance(a) {
  appearance = { ...a };
  colors = personColors(appearance);
  cache.clear();
}

// All primitives of the person for one pose.
export function personPrims(a, C, P) {
  const { prims, head } = bodyPrims(a, C, P);
  return [...prims, ...headPrims(a, C, head), ...hairPrims(a, C, head)];
}

// anim: 'idle' | 'walk' | 'run'; frame: 0..WALK_FRAMES-1 (ignored for idle).
export function characterFrame(facing, anim = 'idle', frame = 0) {
  const key = `${facing}|${anim}|${anim === 'idle' ? 0 : frame}`;
  let s = cache.get(key);
  if (!s) {
    const [dx, dy] = FACING_DIR[facing];
    const prims = personPrims(appearance, colors, pose(anim, frame, WALK_FRAMES));
    // Model forward (+y) rotated onto the facing direction.
    s = rasterize(prims, { yaw: Math.atan2(-dx, dy) });
    cache.set(key, s);
  }
  return s;
}
