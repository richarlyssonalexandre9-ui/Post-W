import { TILE_W, TILE_H, ART } from '../config.js';

const HW = TILE_W / 2;
const HH = TILE_H / 2;

// World (x, y in tiles, z in model px) -> screen (art px, before camera).
export function toScreen(x, y, z = 0) {
  return { x: (x - y) * HW, y: (x + y) * HH - z * ART };
}

// Screen (art px, before camera) -> world point on the floor plane (z = 0).
export function toWorld(sx, sy) {
  return { x: sy / TILE_H + sx / TILE_W, y: sy / TILE_H - sx / TILE_W };
}

// The 8 facings, clockwise from screen-right, and their world directions.
// SE = +x (screen down-right), SW = +y, S = screen down, E = screen right...
export const FACINGS = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
const R = Math.SQRT1_2;
export const FACING_DIR = {
  E: [R, -R], SE: [1, 0], S: [R, R], SW: [0, 1], W: [-R, R], NW: [-1, 0], N: [-R, -R], NE: [0, -1],
};

// Facing for a screen-space direction (x right, y down).
export function facingFromScreen(sx, sy) {
  const i = Math.round(Math.atan2(sy, sx) / (Math.PI / 4));
  return FACINGS[((i % 8) + 8) % 8];
}

// Facing for a world-space direction.
export const facingFromWorld = (dx, dy) => facingFromScreen((dx - dy) * 2, dx + dy);
