// Examining objects. An object is interactive when strings/en.js has
// `object.<textKey>.examine` (and `object.<textKey>.name` for its title).

import { REACH } from '../config.js';
import { hasText, t } from '../core/i18n.js';

// World direction of each facing (SE = +x, SW = +y, NE = -y, NW = -x).
const FACING_DIR = { SE: [1, 0], SW: [0, 1], NE: [0, -1], NW: [-1, 0] };

export function isInteractive(o) {
  return hasText(`object.${o.textKey}.examine`);
}

// Vector from the player to the closest point of the object's footprint.
function toObject(p, o) {
  const cx = Math.max(o.x0, Math.min(o.x1, p.x));
  const cy = Math.max(o.y0, Math.min(o.y1, p.y));
  return { dx: cx - p.x, dy: cy - p.y, d: Math.hypot(cx - p.x, cy - p.y) };
}

export function inReach(player, o, reach = REACH) {
  return toObject(player, o).d <= reach;
}

// The object `E` would examine: within reach, preferring what the player is facing.
export function nearestInteractive(world, player) {
  const [fx, fy] = FACING_DIR[player.facing];
  let best = null;
  let bestScore = Infinity;
  for (const o of world.objects) {
    if (!isInteractive(o)) continue;
    const { dx, dy, d } = toObject(player, o);
    if (d > REACH) continue;
    const align = d > 1e-6 ? (dx * fx + dy * fy) / d : 1;
    const score = d - 0.3 * align;
    if (score < bestScore) {
      bestScore = score;
      best = o;
    }
  }
  return best;
}

// Turn the player toward the object.
export function faceObject(player, o) {
  let { dx, dy } = toObject(player, o);
  if (Math.hypot(dx, dy) < 1e-6) {
    dx = (o.x0 + o.x1) / 2 - player.x;
    dy = (o.y0 + o.y1) / 2 - player.y;
  }
  const sx = dx - dy; // screen-space direction
  const sy = dx + dy;
  player.facing = (sy > 0 ? 'S' : 'N') + (sx > 0 ? 'E' : 'W');
}

// A free spot next to the object, in the same room, as close as possible to the player.
export function approachPoint(world, o, player) {
  const cx = (o.x0 + o.x1) / 2;
  const cy = (o.y0 + o.y1) / 2;
  const room = world.roomAt(cx, cy);
  let best = null;
  let bestD = Infinity;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    for (let r = 0; r < 2.5; r += 0.05) {
      const x = cx + dx * r;
      const y = cy + dy * r;
      const tile = world.tileAt(Math.floor(x), Math.floor(y));
      if (!tile || tile.kind === 'wall' || tile.kind === 'void') break;
      if (!world.standable(x, y)) continue;
      if (room < 0 || world.roomAt(x, y) === room) {
        const d = Math.hypot(x - player.x, y - player.y);
        if (d < bestD) {
          bestD = d;
          best = { x, y };
        }
      }
      break;
    }
  }
  return best || { x: cx, y: cy };
}

export const objectName = (o) => t(`object.${o.textKey}.name`);
export const objectText = (o) => t(`object.${o.textKey}.examine`);
