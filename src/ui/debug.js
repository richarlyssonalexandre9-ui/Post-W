// Debug overlay (?debug=1, toggle with F3): FPS, positions, blocked tiles, path, zoom.

import { drawText } from './font.js';
import { toScreen } from '../engine/iso.js';
import { diamond } from '../art/markers.js';

let blocked = null;

// Drawn in world px on the floor, under walls and furniture: tiles whose center is not
// walkable, and the current click path.
export function drawDebugWorld(ctx, game) {
  const { world, player } = game;
  if (!blocked) blocked = diamond(0.9, '#ff4d4d', false, 0.35);
  for (const t of world.tiles) {
    if (t.kind === 'wall' || t.kind === 'void') continue;
    if (world.standable(t.i + 0.5, t.j + 0.5)) continue;
    const s = toScreen(t.i + 0.5, t.j + 0.5);
    ctx.drawImage(blocked.canvas, s.x + blocked.left, s.y + blocked.top);
  }

  if (player.path.length) {
    ctx.fillStyle = '#7dff9a';
    let prev = toScreen(player.x, player.y);
    for (const wp of player.path) {
      const s = toScreen(wp.x, wp.y);
      // Dotted line, one world pixel per dot.
      const n = Math.ceil(Math.hypot(s.x - prev.x, s.y - prev.y) / 3);
      for (let k = 0; k <= n; k++) {
        ctx.fillRect(Math.round(prev.x + ((s.x - prev.x) * k) / n), Math.round(prev.y + ((s.y - prev.y) * k) / n), 1, 1);
      }
      prev = s;
    }
  }
}

// Drawn in UI px on top of everything.
export function drawDebugText(ctx, game, fps) {
  const { world, player, view } = game;
  const room = world.rooms[player.room];
  const lines = [
    `fps ${fps.toFixed(0)}`,
    `pos ${player.x.toFixed(2)}, ${player.y.toFixed(2)}  ${player.facing}`,
    `room ${room ? room.id : '-'}   zoom ${(view.k / view.S).toFixed(2)}`,
  ];
  if (game.hoverTile) lines.push(`tile ${game.hoverTile.i}, ${game.hoverTile.j}`);
  lines.forEach((l, k) => drawText(ctx, l, 4, 4 + k * 10, { color: '#d6ffd9', outline: '#000' }));
}
