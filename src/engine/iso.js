import { TILE_W, TILE_H } from '../config.js';

const HW = TILE_W / 2;
const HH = TILE_H / 2;

// World (x, y in tiles, z in px) -> screen (px, before camera).
export function toScreen(x, y, z = 0) {
  return { x: (x - y) * HW, y: (x + y) * HH - z };
}

// Screen (px, before camera) -> world point on the floor plane (z = 0).
export function toWorld(sx, sy) {
  return { x: sy / TILE_H + sx / TILE_W, y: sy / TILE_H - sx / TILE_W };
}
