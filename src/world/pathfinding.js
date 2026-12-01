// Click-to-move pathfinding: A* over tiles (8 directions), then string-pulling.
// Every path segment is checked against the real collision shapes, so paths never
// clip furniture corners.

import { PLAYER_RADIUS } from '../config.js';

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function segmentClear(world, ax, ay, bx, by, r = PLAYER_RADIUS) {
  const dist = Math.hypot(bx - ax, by - ay);
  const n = Math.max(1, Math.ceil(dist / 0.08));
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    if (world.collidesAt(ax + (bx - ax) * t, ay + (by - ay) * t, r)) return false;
  }
  return true;
}

// Candidate destinations: the clicked point itself, or the nearest free tile centers.
function goalCandidates(world, to) {
  const out = [];
  if (world.standable(to.x, to.y)) out.push({ x: to.x, y: to.y });
  const ti = Math.floor(to.x);
  const tj = Math.floor(to.y);
  const list = [];
  for (let j = tj - 3; j <= tj + 3; j++) {
    for (let i = ti - 3; i <= ti + 3; i++) {
      const cx = i + 0.5;
      const cy = j + 0.5;
      if (world.standable(cx, cy)) list.push({ x: cx, y: cy, d: Math.hypot(cx - to.x, cy - to.y) });
    }
  }
  list.sort((a, b) => a.d - b.d);
  for (const c of list.slice(0, 6)) out.push({ x: c.x, y: c.y });
  return out;
}

function astar(world, from, goal) {
  const { w, h } = world;
  const si = Math.floor(from.x);
  const sj = Math.floor(from.y);
  const gi = Math.floor(goal.x);
  const gj = Math.floor(goal.y);
  const start = sj * w + si;
  const target = gj * w + gi;

  const pos = (n) => {
    if (n === start) return from;
    if (n === target) return goal;
    return { x: (n % w) + 0.5, y: Math.floor(n / w) + 0.5 };
  };

  const g = new Map([[start, 0]]);
  const came = new Map();
  const open = new Set([start]);
  const f = new Map([[start, Math.hypot(goal.x - from.x, goal.y - from.y)]]);
  const closed = new Set();

  while (open.size) {
    let cur = -1;
    let best = Infinity;
    for (const n of open) {
      const v = f.get(n);
      if (v < best) { best = v; cur = n; }
    }
    if (cur === target) {
      const path = [];
      let n = cur;
      while (n !== start) {
        path.push(pos(n));
        n = came.get(n);
      }
      return path.reverse();
    }
    open.delete(cur);
    closed.add(cur);
    const ci = cur % w;
    const cj = Math.floor(cur / w);
    const cp = pos(cur);
    for (const [di, dj] of DIRS8) {
      const ni = ci + di;
      const nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
      const n = nj * w + ni;
      if (closed.has(n)) continue;
      const np = pos(n);
      if (n !== target && !world.standable(np.x, np.y)) continue;
      if (!segmentClear(world, cp.x, cp.y, np.x, np.y)) continue;
      const cost = g.get(cur) + Math.hypot(np.x - cp.x, np.y - cp.y);
      if (cost < (g.get(n) ?? Infinity)) {
        g.set(n, cost);
        came.set(n, cur);
        f.set(n, cost + Math.hypot(goal.x - np.x, goal.y - np.y));
        open.add(n);
      }
    }
  }
  return null;
}

function smooth(world, from, pts) {
  const out = [];
  let cur = from;
  let i = 0;
  while (i < pts.length) {
    let far = i;
    for (let k = pts.length - 1; k > i; k--) {
      if (segmentClear(world, cur.x, cur.y, pts[k].x, pts[k].y)) { far = k; break; }
    }
    out.push(pts[far]);
    cur = pts[far];
    i = far + 1;
  }
  return out;
}

// Returns a list of waypoints (world points) or null if nothing is reachable.
export function findPath(world, from, to) {
  for (const goal of goalCandidates(world, to)) {
    if (segmentClear(world, from.x, from.y, goal.x, goal.y)) return [goal];
    const path = astar(world, from, goal);
    if (path) return smooth(world, from, path);
  }
  return null;
}
