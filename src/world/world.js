// Loads a map: tiles, rooms, walls (with cutaway state), objects and collision queries.

import { OBJECTS } from '../data/objects.js';
import { WALL_H, WALL_CUT_H, WALL_ANIM_SPEED, PLAYER_RADIUS } from '../config.js';

const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const isRoomTile = (t) => t && (t.kind === 'floor' || t.kind === 'stairs');
const isWalkableTile = (t) => t && (t.kind === 'floor' || t.kind === 'door');

export function createWorld(map) {
  const h = map.grid.length;
  const w = map.grid[0].length;

  const tiles = new Array(w * h);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const def = map.legend[map.grid[j][i]] || { kind: 'void' };
      // feature: 'window' | 'door' (a closed door in a wall) | null
      tiles[j * w + i] = { i, j, kind: def.kind, floor: def.floor || null, feature: def.feature || null, room: -1 };
    }
  }
  const tileAt = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? null : tiles[j * w + i]);

  // Rooms: areas of floor enclosed by walls (doorways separate rooms).
  const rooms = [];
  for (const t of tiles) {
    if (!isRoomTile(t) || t.room >= 0) continue;
    const room = { index: rooms.length, id: `room${rooms.length}`, wall: 'paintCream', tiles: [] };
    rooms.push(room);
    t.room = room.index;
    const stack = [t];
    while (stack.length) {
      const c = stack.pop();
      room.tiles.push(c);
      for (const [di, dj] of DIRS4) {
        const n = tileAt(c.i + di, c.j + dj);
        if (isRoomTile(n) && n.room < 0) {
          n.room = room.index;
          stack.push(n);
        }
      }
    }
  }
  for (const r of map.rooms || []) {
    const t = tileAt(r.at[0], r.at[1]);
    if (t && t.room >= 0) Object.assign(rooms[t.room], { id: r.id, wall: r.wall });
  }

  // Style of a wall face, from the tile it faces.
  function faceStyle(n) {
    if (!n || n.kind === 'void') return 'exterior';
    if (n.kind === 'wall') return 'cut';
    if (n.kind === 'door') {
      // Side of a doorway: paint it like the room in front of the door (+x, else +y).
      const front = [tileAt(n.i + 1, n.j), tileAt(n.i, n.j + 1)].find((t) => t && t.room >= 0);
      return front ? rooms[front.room].wall : 'paintCream';
    }
    return rooms[n.room].wall;
  }

  // Walls. A wall "occludes" the rooms right behind it on screen; when the player is in
  // one of those rooms the wall is cut down so the room stays visible.
  const walls = [];
  for (const t of tiles) {
    if (t.kind !== 'wall') continue;
    const occludes = new Set();
    for (let a = 0; a <= 3; a++) {
      for (let b = 0; b <= 3; b++) {
        if ((a === 0 && b === 0) || Math.abs(a - b) > 1) continue;
        const n = tileAt(t.i - a, t.j - b);
        if (n && n.room >= 0) occludes.add(n.room);
      }
    }
    walls.push({
      i: t.i,
      j: t.j,
      left: faceStyle(tileAt(t.i, t.j + 1)), // +y face
      right: faceStyle(tileAt(t.i + 1, t.j)), // +x face
      feature: t.feature,
      occludes,
      h: WALL_H,
      fade: 1,
    });
  }

  // Objects with their world footprint.
  const objects = (map.objects || []).map((o, index) => {
    const def = OBJECTS[o.type];
    if (!def) throw new Error('Unknown object type: ' + o.type);
    const front = o.front || 'y';
    const [sw, sd] = def.size;
    const turned = front === 'x' || front === '-x';
    const fw = turned ? sd : sw;
    const fd = turned ? sw : sd;
    return {
      index,
      type: o.type,
      model: def.model,
      size: def.size,
      textKey: o.examine || o.type, // texts: object.<textKey>.name / .examine in strings/en.js
      front,
      solid: def.solid !== false,
      x0: o.x,
      y0: o.y,
      x1: o.x + fw,
      y1: o.y + fd,
      z0: 0,
      z1: 20, // replaced by the real model height when the sprite is built
      sprite: null,
      fade: 1,
    };
  });

  // Sunlight patches on the floor, in front of windows on the back walls.
  const sunPatches = [];
  for (const t of tiles) {
    if (t.feature !== 'window') continue;
    if (isRoomTile(tileAt(t.i, t.j + 1))) sunPatches.push({ dir: 'y', at: t.j + 1, a: t.i + 0.28, b: t.i + 0.72 });
    if (isRoomTile(tileAt(t.i + 1, t.j))) sunPatches.push({ dir: 'x', at: t.i + 1, a: t.j + 0.28, b: t.j + 0.72 });
  }

  function collides(x0, y0, x1, y1) {
    const i0 = Math.floor(x0);
    const i1 = Math.floor(x1 - 1e-9);
    const j0 = Math.floor(y0);
    const j1 = Math.floor(y1 - 1e-9);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        if (!isWalkableTile(tileAt(i, j))) return true;
      }
    }
    for (const o of objects) {
      if (o.solid && x0 < o.x1 && x1 > o.x0 && y0 < o.y1 && y1 > o.y0) return true;
    }
    return false;
  }

  const collidesAt = (x, y, r = PLAYER_RADIUS) => collides(x - r, y - r, x + r, y + r);

  function roomAt(x, y) {
    const t = tileAt(Math.floor(x), Math.floor(y));
    return t ? t.room : -1;
  }

  function updateWalls(dt, room, instant = false) {
    for (const wl of walls) {
      const target = wl.occludes.has(room) ? WALL_CUT_H : WALL_H;
      if (instant) wl.h = target;
      else if (wl.h < target) wl.h = Math.min(target, wl.h + WALL_ANIM_SPEED * dt);
      else if (wl.h > target) wl.h = Math.max(target, wl.h - WALL_ANIM_SPEED * dt);
    }
  }

  return {
    id: map.id,
    w,
    h,
    tiles,
    tileAt,
    rooms,
    walls,
    objects,
    decals: map.decals || [],
    stairs: map.stairs || [],
    sunPatches,
    spawn: map.spawn,
    collides,
    collidesAt,
    standable: (x, y, r) => !collidesAt(x, y, r),
    roomAt,
    updateWalls,
  };
}
