// Debug overlay (?debug=1, toggle with F3): FPS, positions, blocked tiles, path.

import { drawText } from './font.js';
import { toScreen } from '../engine/iso.js';
import { diamond } from '../art/markers.js';

let blocked = null;

// Drawn on the floor, under walls and furniture: tiles whose center is not walkable.
export function drawDebugFloor(ctx, game, cx, cy) {
  if (!blocked) blocked = diamond(0.9, '#ff4d4d', false, 0.35);
  for (const t of game.world.tiles) {
    if (t.kind === 'wall' || t.kind === 'void') continue;
    if (game.world.standable(t.i + 0.5, t.j + 0.5)) continue;
    const s = toScreen(t.i + 0.5, t.j + 0.5);
    ctx.drawImage(blocked.canvas, s.x + blocked.left - cx, s.y + blocked.top - cy);
  }
}

// Drawn on top: click path and text.
export function drawDebug(ctx, game, renderer, fps) {
  const { world, player } = game;
  const cx = Math.round(renderer.cam.x);
  const cy = Math.round(renderer.cam.y);

  if (player.path.length) {
    ctx.strokeStyle = '#7dff9a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    let s = toScreen(player.x, player.y);
    ctx.moveTo(Math.round(s.x - cx) + 0.5, Math.round(s.y - cy) + 0.5);
    for (const wp of player.path) {
      s = toScreen(wp.x, wp.y);
      ctx.lineTo(Math.round(s.x - cx) + 0.5, Math.round(s.y - cy) + 0.5);
    }
    ctx.stroke();
  }

  const room = world.rooms[player.room];
  const lines = [
    `fps ${fps.toFixed(0)}`,
    `pos ${player.x.toFixed(2)}, ${player.y.toFixed(2)}  ${player.facing}`,
    `room ${room ? room.id : '-'}`,
  ];
  if (game.hoverTile) lines.push(`tile ${game.hoverTile.i}, ${game.hoverTile.j}`);
  lines.forEach((l, k) => drawText(ctx, l, 4, 4 + k * 10, { color: '#d6ffd9', outline: '#000' }));
}
