// Loads a map: tiles, rooms, walls (with cutaway state), objects and collision queries.

import { OBJECTS } from '../data/objects.js';
import { WALL_H, WALL_CUT_H, WALL_ANIM_SPEED, WALL_T, DOOR_TOP, PLAYER_RADIUS } from '../config.js';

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

  // Floor region: the tile whose floor shows at (x, y). Walls run through the middle of
  // wall tiles, so each side of a wall tile shows the floor of the room on that side.
  function regionTile(x, y) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const t = tileAt(i, j);
    if (!t || t.kind !== 'wall') return t;
    const sx = x - i < 0.5 ? -1 : 1;
    const sy = y - j < 0.5 ? -1 : 1;
    for (const [di, dj] of [[sx, 0], [0, sy], [sx, sy]]) {
      const n = tileAt(i + di, j + dj);
      if (isRoomTile(n)) return n;
    }
    return null;
  }

  // Style of a wall face, from what lies right in front of it.
  function faceStyle(x, y) {
    const n = regionTile(x, y);
    if (!n || n.kind === 'void') return 'exterior';
    if (n.kind === 'wall' || n.kind === 'door') return 'jamb';
    return rooms[n.room].wall;
  }

  // Walls: thin slabs (WALL_T) through the middle of wall tiles, joined to the
  // neighbouring walls; doorways get a lintel above the opening. A wall "occludes" the
  // rooms right behind it on screen; when the player is in one of those rooms the wall
  // is cut down so the room stays visible.
  const isWallish = (n) => n && (n.kind === 'wall' || n.kind === 'door');
  const A0 = 0.5 - WALL_T / 2;
  const A1 = 0.5 + WALL_T / 2;
  function wallRects(t) {
    const { i, j } = t;
    const nW = isWallish(tileAt(i - 1, j));
    const nE = isWallish(tileAt(i + 1, j));
    const nN = isWallish(tileAt(i, j - 1));
    const nS = isWallish(tileAt(i, j + 1));
    const horiz = nW || nE;
    const vert = nN || nS;
    if (t.kind === 'door' || (horiz && !vert)) {
      if (t.kind === 'door' && !horiz) return [{ x0: i + A0, y0: j, x1: i + A1, y1: j + 1, axis: 'y' }];
      return [{ x0: t.kind === 'door' || nW ? i : i + A0, y0: j + A0, x1: t.kind === 'door' || nE ? i + 1 : i + A1, y1: j + A1, axis: 'x' }];
    }
    if (vert && !horiz) return [{ x0: i + A0, y0: nN ? j : j + A0, x1: i + A1, y1: nS ? j + 1 : j + A1, axis: 'y' }];
    const out = [{ x0: i + A0, y0: j + A0, x1: i + A1, y1: j + A1, axis: 'post' }];
    if (nW) out.push({ x0: i, y0: j + A0, x1: i + A0, y1: j + A1, axis: 'x' });
    if (nE) out.push({ x0: i + A1, y0: j + A0, x1: i + 1, y1: j + A1, axis: 'x' });
    if (nN) out.push({ x0: i + A0, y0: j, x1: i + A1, y1: j + A0, axis: 'y' });
    if (nS) out.push({ x0: i + A0, y0: j + A1, x1: i + A1, y1: j + 1, axis: 'y' });
    return out;
  }

  const walls = [];
  for (const t of tiles) {
    if (t.kind !== 'wall' && t.kind !== 'door') continue;
    const occludes = new Set();
    for (let a = 0; a <= 3; a++) {
      for (let b = 0; b <= 3; b++) {
        if ((a === 0 && b === 0) || Math.abs(a - b) > 1) continue;
        const n = tileAt(t.i - a, t.j - b);
        if (n && n.room >= 0) occludes.add(n.room);
      }
    }
    t.walls = [];
    for (const r of wallRects(t)) {
      const cx = (r.x0 + r.x1) / 2;
      const cy = (r.y0 + r.y1) / 2;
      const wl = {
        ...r,
        i: t.i,
        j: t.j,
        z0: t.kind === 'door' ? DOOR_TOP : 0,
        lintel: t.kind === 'door',
        styleY: faceStyle(cx, r.y1 + 0.02), // +y face
        styleX: faceStyle(r.x1 + 0.02, cy), // +x face
        // Windows and doors sit on the long face of a straight wall (one piece per tile).
        feature: t.kind === 'wall' && Math.max(r.x1 - r.x0, r.y1 - r.y0) > 0.99 ? t.feature : null,
        occludes,
        h: WALL_H,
        fade: 1,
      };
      walls.push(wl);
      t.walls.push(wl);
    }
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
    const ob = {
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
    if (def.snap !== false) snapToWalls(ob);
    return ob;
  });

  // Furniture authored against a wall tile's edge moves up to the wall's face (walls are
  // thinner than a tile). Keeps any small gap the map gave it.
  function snapToWalls(o) {
    const wallsAlong = (fixed, from, to, alongX) => {
      for (let v = Math.floor(from + 0.01); v <= Math.floor(to - 0.01); v++) {
        const t = alongX ? tileAt(v, fixed) : tileAt(fixed, v);
        if (!t || t.kind !== 'wall') return false;
      }
      return true;
    };
    const near = (v) => Math.abs(v - Math.round(v)) <= 0.16;
    const back = 1 - A1; // distance from a tile edge to the wall face
    let dy = 0;
    if (near(o.y0) && wallsAlong(Math.round(o.y0) - 1, o.x0, o.x1, true)) dy -= back;
    if (near(o.y1) && wallsAlong(Math.round(o.y1), o.x0, o.x1, true)) dy += back;
    let dx = 0;
    if (near(o.x0) && wallsAlong(Math.round(o.x0) - 1, o.y0, o.y1, false)) dx -= back;
    if (near(o.x1) && wallsAlong(Math.round(o.x1), o.y0, o.y1, false)) dx += back;
    if (Math.abs(dy) < 1) { o.y0 += dy; o.y1 += dy; }
    if (Math.abs(dx) < 1) { o.x0 += dx; o.x1 += dx; }
  }

  // Sunlight patches on the floor, in front of windows on the back walls.
  const sunPatches = [];
  for (const t of tiles) {
    if (t.feature !== 'window') continue;
    if (isRoomTile(tileAt(t.i, t.j + 1))) sunPatches.push({ dir: 'y', at: t.j + A1, a: t.i + 0.24, b: t.i + 0.76 });
    if (isRoomTile(tileAt(t.i + 1, t.j))) sunPatches.push({ dir: 'x', at: t.i + A1, a: t.j + 0.24, b: t.j + 0.76 });
  }

  // Collision: wall slabs (not lintels), anything outside the house, stairs, furniture.
  const SLACK = 0.01;
  function collides(x0, y0, x1, y1) {
    const i0 = Math.floor(x0);
    const i1 = Math.floor(x1 - 1e-9);
    const j0 = Math.floor(y0);
    const j1 = Math.floor(y1 - 1e-9);
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const t = tileAt(i, j);
        if (!t) return true;
        if (t.kind === 'wall') {
          for (const wl of t.walls) {
            if (x0 < wl.x1 + SLACK && x1 > wl.x0 - SLACK && y0 < wl.y1 + SLACK && y1 > wl.y0 - SLACK) return true;
          }
          // The part of the tile beyond the wall must be floor too.
          const cx0 = Math.max(x0, i), cx1 = Math.min(x1, i + 1 - 1e-6);
          const cy0 = Math.max(y0, j), cy1 = Math.min(y1, j + 1 - 1e-6);
          for (const [px, py] of [[cx0, cy0], [cx1, cy0], [cx0, cy1], [cx1, cy1]]) {
            if (!isWalkableTile(regionTile(px, py))) return true;
          }
        } else if (!isWalkableTile(t)) return true;
      }
    }
    for (const o of objects) {
      if (o.solid && x0 < o.x1 && x1 > o.x0 && y0 < o.y1 && y1 > o.y0) return true;
    }
    return false;
  }

  const collidesAt = (x, y, r = PLAYER_RADIUS) => collides(x - r, y - r, x + r, y + r);

  function roomAt(x, y) {
    const t = regionTile(x, y);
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
    regionTile,
    collides,
    collidesAt,
    standable: (x, y, r) => !collidesAt(x, y, r),
    roomAt,
    updateWalls,
  };
}
