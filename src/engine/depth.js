// Depth sorting for isometric boxes.
// Each item has a world box (x0..x1, y0..y1, z0..z1) and a screen rect (dx, dy, w, h).
// Items whose rects overlap are ordered by a separating-axis test, then topologically sorted.

const EPS = 1e-6;

// True if `a` must be drawn before `b` (a is behind b). Boxes must not intersect.
function behind(a, b) {
  if (a.x1 <= b.x0 + EPS) return true;
  if (b.x1 <= a.x0 + EPS) return false;
  if (a.y1 <= b.y0 + EPS) return true;
  if (b.y1 <= a.y0 + EPS) return false;
  if (a.z1 <= b.z0 + EPS) return true;
  if (b.z1 <= a.z0 + EPS) return false;
  return key(a) < key(b);
}

const key = (it) => it.x0 + it.x1 + it.y0 + it.y1;

const rectsOverlap = (a, b) => a.dx < b.dx + b.w && b.dx < a.dx + a.w && a.dy < b.dy + b.h && b.dy < a.dy + a.h;

export function depthSort(items) {
  const n = items.length;
  const indeg = new Int32Array(n);
  const next = Array.from({ length: n }, () => []);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (!rectsOverlap(items[i], items[j])) continue;
      if (behind(items[i], items[j])) { next[i].push(j); indeg[j]++; } else { next[j].push(i); indeg[i]++; }
    }
  }
  const placed = new Uint8Array(n);
  const ready = [];
  for (let i = 0; i < n; i++) if (indeg[i] === 0) ready.push(i);
  const out = [];
  while (out.length < n) {
    if (!ready.length) {
      // Cycle (should not happen with non-intersecting boxes): force the frontmost-key item.
      let best = -1;
      for (let i = 0; i < n; i++) if (!placed[i] && (best < 0 || key(items[i]) < key(items[best]))) best = i;
      ready.push(best);
    }
    let bi = 0;
    for (let k = 1; k < ready.length; k++) if (key(items[ready[k]]) < key(items[ready[bi]])) bi = k;
    const i = ready.splice(bi, 1)[0];
    if (placed[i]) continue;
    placed[i] = 1;
    out.push(items[i]);
    for (const j of next[i]) if (!placed[j] && --indeg[j] === 0) ready.push(j);
  }
  return out;
}
