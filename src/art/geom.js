// 3D primitives for the procedural art, and ray intersection.
//
// Authoring units: x, y in tiles; z in "model px" (1/16 of a tile, the height unit used
// by every model: a wall is 48). Internally everything is metric (tiles on all axes).
//
// Primitives (all take an optional `o` with extra fields, e.g. { tex, alpha, r, shine,
// emit, edge, cast, rot }):
//   box(x0, y0, z0, x1, y1, z1, mat, tex, alpha)  axis-aligned; o.r = bevel radius (tiles)
//   ell(cx, cy, cz, rx, ry, rz, mat, o)          ellipsoid (rz in model px)
//   cyl(cx, cy, z0, z1, rx, ry, mat, o)          vertical cylinder; o.top = top radius scale
//   cap(ax, ay, az, bx, by, bz, r, mat, o)       capsule (r in tiles)
// `o.rot` (box/ell/cyl): 3x3 rotation, local -> model, rows [[xx, xy, xz], ...]; boxes
// with a rotation turn around their center.
// `o.clip` / `o.cut`: lists of planes [nx, ny, nz, d] in metric model space (not moved by
// translate()): a hit counts only if it is on the side n . P >= d of every `clip` plane,
// and not on that side of every `cut` plane (only the near surface is tested, so a
// clipped shell must have something inside it, e.g. hair over a head).
// `mat` is a color ramp (a RAMPS key or a 5-color array).

export const ZU = 16; // model px per tile (height unit)

export function box(x0, y0, z0, x1, y1, z1, mat, tex = null, alpha = 1) {
  return { kind: 'box', x0, y0, z0, x1, y1, z1, mat, tex, alpha };
}
export const ell = (cx, cy, cz, rx, ry, rz, mat, o = {}) => ({ kind: 'ell', cx, cy, cz, rx, ry, rz, mat, alpha: 1, ...o });
export const cyl = (cx, cy, z0, z1, rx, ry, mat, o = {}) => ({ kind: 'cyl', cx, cy, z0, z1, rx, ry: ry ?? rx, mat, alpha: 1, ...o });
export const cap = (ax, ay, az, bx, by, bz, r, mat, o = {}) => ({ kind: 'cap', ax, ay, az, bx, by, bz, r, mat, alpha: 1, ...o });
// Smooth blend of ellipsoids (ray-marched), for organic shapes such as a face. Parts are
// METRIC (all axes in tiles): { c: [x, y, z], r: [rx, ry, rz], k: blend radius, sub: true
// to carve the part out instead of adding it }.
export const blob = (parts, mat, o = {}) => ({ kind: 'blob', parts, mat, alpha: 1, ...o });
// Extra fields on any primitive (e.g. with(box(...), { r: 0.03 })).
export const withProps = (p, o) => Object.assign(p, o);

// --- Rotations -----------------------------------------------------------------------

export const rotX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, -s], [0, s, c]]; };
export const rotY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, 0, s], [0, 1, 0], [-s, 0, c]]; };
export const rotZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
export function matMul(a, b) {
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) m[i][j] = a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j];
  return m;
}
const SWAP = [[0, 1, 0], [1, 0, 0], [0, 0, 1]];
const FLIPY = [[1, 0, 0], [0, -1, 0], [0, 0, 1]];

// --- Placement helpers (used by furniture orientation) ---------------------------------

export function translate(prims, dx, dy, dz = 0) {
  return prims.map((p) => {
    switch (p.kind) {
      case 'box': return { ...p, x0: p.x0 + dx, x1: p.x1 + dx, y0: p.y0 + dy, y1: p.y1 + dy, z0: p.z0 + dz, z1: p.z1 + dz };
      case 'ell': return { ...p, cx: p.cx + dx, cy: p.cy + dy, cz: p.cz + dz };
      case 'cyl': return { ...p, cx: p.cx + dx, cy: p.cy + dy, z0: p.z0 + dz, z1: p.z1 + dz };
      default: return { ...p, ax: p.ax + dx, bx: p.bx + dx, ay: p.ay + dy, by: p.by + dy, az: p.az + dz, bz: p.bz + dz };
    }
  });
}

// Mirror across the x = y diagonal (a model facing +y ends up facing +x). Box texture
// callbacks keep getting authoring-frame faces and coordinates.
export function swapXY(p) {
  const rot = p.rot ? matMul(matMul(SWAP, p.rot), SWAP) : undefined;
  const tex = p.tex
    ? (face, lx, ly, lz, pp, hit) => p.tex(face === 'left' ? 'right' : face === 'right' ? 'left' : face, ly, lx, lz, pp, hit)
    : null;
  switch (p.kind) {
    case 'box': return { ...p, x0: p.y0, x1: p.y1, y0: p.x0, y1: p.x1, tex, rot };
    case 'ell': return { ...p, cx: p.cy, cy: p.cx, rx: p.ry, ry: p.rx, tex, rot };
    case 'cyl': return { ...p, cx: p.cy, cy: p.cx, rx: p.ry, ry: p.rx, tex, rot };
    default: return { ...p, ax: p.ay, ay: p.ax, bx: p.by, by: p.bx, tex };
  }
}

// Mirror along y inside a footprint of the given depth (the front ends up facing -y).
// Box textures see the front ('left') face as 'back'.
export function flipY(p, depth) {
  const rot = p.rot ? matMul(matMul(FLIPY, p.rot), FLIPY) : undefined;
  const tex = p.tex
    ? (face, lx, ly, lz, pp, hit) => p.tex(face === 'left' ? 'back' : face, lx, face === 'left' ? ly : spanY(p) - ly, lz, pp, hit)
    : null;
  switch (p.kind) {
    case 'box': return { ...p, y0: depth - p.y1, y1: depth - p.y0, tex, rot };
    case 'ell': return { ...p, cy: depth - p.cy, tex, rot };
    case 'cyl': return { ...p, cy: depth - p.cy, tex, rot };
    default: return { ...p, ay: depth - p.ay, by: depth - p.by, tex };
  }
}
const spanY = (p) => (p.kind === 'box' ? p.y1 - p.y0 : 0);

// --- Preparation: metric center / rotation / bounds -----------------------------------

const IDENT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

// Returns an internal record used by the intersection code.
export function prepare(p, index) {
  const q = { p, index, kind: p.kind, R: p.rot || IDENT, c: [0, 0, 0], h: [0, 0, 0] };
  switch (p.kind) {
    case 'box':
      q.c = [(p.x0 + p.x1) / 2, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2 / ZU];
      q.h = [(p.x1 - p.x0) / 2, (p.y1 - p.y0) / 2, (p.z1 - p.z0) / 2 / ZU];
      q.bev = p.r || 0;
      break;
    case 'ell':
      q.c = [p.cx, p.cy, p.cz / ZU];
      q.h = [p.rx, p.ry, p.rz / ZU];
      break;
    case 'cyl': {
      q.c = [p.cx, p.cy, (p.z0 + p.z1) / 2 / ZU];
      q.h = [p.rx, p.ry, (p.z1 - p.z0) / 2 / ZU];
      const k = p.top ?? 1; // radius scale at the top
      q.beta = (k - 1) / (2 * q.h[2]);
      q.alpha = 1 + q.beta * q.h[2];
      q.kmax = Math.max(1, k);
      break;
    }
    default:
      q.a = [p.ax, p.ay, p.az / ZU];
      q.b = [p.bx, p.by, p.bz / ZU];
      q.r = p.r;
  }
  // Model-space bounds (axis-aligned) and a bounding sphere.
  if (q.kind === 'cap') {
    q.lo = [0, 1, 2].map((i) => Math.min(q.a[i], q.b[i]) - q.r);
    q.hi = [0, 1, 2].map((i) => Math.max(q.a[i], q.b[i]) + q.r);
  } else if (q.kind === 'blob') {
    const add = p.parts.filter((pt) => !pt.sub);
    q.lo = [0, 1, 2].map((i) => Math.min(...add.map((pt) => pt.c[i] - pt.r[i] - (pt.k || 0))));
    q.hi = [0, 1, 2].map((i) => Math.max(...add.map((pt) => pt.c[i] + pt.r[i] + (pt.k || 0))));
  } else {
    const ext = q.kind === 'cyl' ? [q.h[0] * q.kmax, q.h[1] * q.kmax, q.h[2]] : q.h;
    q.lo = [0, 0, 0];
    q.hi = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      const e = Math.abs(q.R[i][0]) * ext[0] + Math.abs(q.R[i][1]) * ext[1] + Math.abs(q.R[i][2]) * ext[2];
      q.lo[i] = q.c[i] - e;
      q.hi[i] = q.c[i] + e;
    }
  }
  q.sc = [0, 1, 2].map((i) => (q.lo[i] + q.hi[i]) / 2);
  q.sr = Math.hypot(q.hi[0] - q.lo[0], q.hi[1] - q.lo[1], q.hi[2] - q.lo[2]) / 2;
  return q;
}

// --- Intersection (nearest hit along o + s*d, s > eps) ---------------------------------
// Writes the hit normal (model space, unnormalized ok) into `n` and returns s, or -1.

export function hitPrim(q, o, d, n, eps = 1e-6) {
  const s = hitRaw(q, o, d, n, eps);
  if (s < 0 || (!q.p.clip && !q.p.cut)) return s;
  // Clipped primitives: the hit counts only on the kept side of the planes.
  const P = [o[0] + s * d[0], o[1] + s * d[1], o[2] + s * d[2]];
  if (q.p.clip && !inside(q.p.clip, P)) return -1;
  if (q.p.cut && inside(q.p.cut, P)) return -1;
  return s;
}
// True if P is on the positive side of every plane [nx, ny, nz, d] (n . P >= d; metric).
const inside = (planes, P) => planes.every((c) => c[0] * P[0] + c[1] * P[1] + c[2] * P[2] >= c[3]);

function hitRaw(q, o, d, n, eps) {
  // Bounding sphere rejection.
  const ox = o[0] - q.sc[0], oy = o[1] - q.sc[1], oz = o[2] - q.sc[2];
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  const bb = ox * d[0] + oy * d[1] + oz * d[2];
  const cc = ox * ox + oy * oy + oz * oz - q.sr * q.sr;
  if (bb * bb - dd * cc < 0) return -1;
  if (q.kind === 'cap') return hitCapsule(q, o, d, n, eps);
  if (q.kind === 'blob') return hitBlob(q, o, d, n, eps, bb / dd, Math.sqrt(Math.max(0, bb * bb - dd * cc)) / dd);
  // Into local space: l = R^T (o - c).
  const R = q.R;
  const px = o[0] - q.c[0], py = o[1] - q.c[1], pz = o[2] - q.c[2];
  const lo0 = R[0][0] * px + R[1][0] * py + R[2][0] * pz;
  const lo1 = R[0][1] * px + R[1][1] * py + R[2][1] * pz;
  const lo2 = R[0][2] * px + R[1][2] * py + R[2][2] * pz;
  const ld0 = R[0][0] * d[0] + R[1][0] * d[1] + R[2][0] * d[2];
  const ld1 = R[0][1] * d[0] + R[1][1] * d[1] + R[2][1] * d[2];
  const ld2 = R[0][2] * d[0] + R[1][2] * d[1] + R[2][2] * d[2];
  let s = -1;
  let n0 = 0, n1 = 0, n2 = 0;
  if (q.kind === 'box') {
    let tn = -Infinity, tf = Infinity, ax = -1;
    const L = [lo0, lo1, lo2], D = [ld0, ld1, ld2];
    for (let i = 0; i < 3; i++) {
      if (Math.abs(D[i]) < 1e-12) {
        if (L[i] < -q.h[i] || L[i] > q.h[i]) return -1;
        continue;
      }
      let t1 = (-q.h[i] - L[i]) / D[i];
      let t2 = (q.h[i] - L[i]) / D[i];
      if (t1 > t2) { const t = t1; t1 = t2; t2 = t; }
      if (t1 > tn) { tn = t1; ax = i; }
      if (t2 < tf) tf = t2;
      if (tn > tf) return -1;
    }
    if (tn <= eps || ax < 0) return -1;
    s = tn;
    const sg = D[ax] > 0 ? -1 : 1;
    if (ax === 0) n0 = sg; else if (ax === 1) n1 = sg; else n2 = sg;
    if (q.bev > 0) {
      // Bevel: bend the normal toward the neighbouring face near the edges.
      const hp = [L[0] + s * D[0], L[1] + s * D[1], L[2] + s * D[2]];
      const nn = [n0, n1, n2];
      for (let i = 0; i < 3; i++) {
        if (i === ax) continue;
        const dist = q.h[i] - Math.abs(hp[i]);
        if (dist < q.bev) nn[i] += Math.sign(hp[i]) * (1 - dist / q.bev);
      }
      [n0, n1, n2] = nn;
    }
    q.lastFace = ax * 2 + (sg > 0 ? 0 : 1); // 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z
  } else if (q.kind === 'ell') {
    const a0 = lo0 / q.h[0], a1 = lo1 / q.h[1], a2 = lo2 / q.h[2];
    const b0 = ld0 / q.h[0], b1 = ld1 / q.h[1], b2 = ld2 / q.h[2];
    const A = b0 * b0 + b1 * b1 + b2 * b2;
    const B = a0 * b0 + a1 * b1 + a2 * b2;
    const C = a0 * a0 + a1 * a1 + a2 * a2 - 1;
    const disc = B * B - A * C;
    if (disc < 0) return -1;
    s = (-B - Math.sqrt(disc)) / A;
    if (s <= eps) return -1;
    n0 = (a0 + s * b0) / q.h[0];
    n1 = (a1 + s * b1) / q.h[1];
    n2 = (a2 + s * b2) / q.h[2];
  } else {
    // Cylinder / frustum along local z: (u/rx)^2 + (v/ry)^2 <= (alpha + beta z)^2.
    const hz = q.h[2];
    const u0 = lo0 / q.h[0], v0 = lo1 / q.h[1], du = ld0 / q.h[0], dv = ld1 / q.h[1];
    const be = q.beta, al = q.alpha;
    const f0 = al + be * lo2, fd = be * ld2;
    const A = du * du + dv * dv - fd * fd;
    const B = u0 * du + v0 * dv - f0 * fd;
    const C = u0 * u0 + v0 * v0 - f0 * f0;
    let best = Infinity;
    if (Math.abs(A) > 1e-12) {
      const disc = B * B - A * C;
      if (disc >= 0) {
        const sq = Math.sqrt(disc);
        for (const t of [(-B - sq) / A, (-B + sq) / A]) {
          if (t <= eps || t >= best) continue;
          const z = lo2 + t * ld2;
          if (z < -hz || z > hz || al + be * z < 0) continue;
          best = t;
          const uu = u0 + t * du, vv = v0 + t * dv;
          n0 = uu / q.h[0]; n1 = vv / q.h[1]; n2 = -(al + be * z) * be;
        }
      }
    }
    if (Math.abs(ld2) > 1e-12) {
      for (const zc of [hz, -hz]) {
        const t = (zc - lo2) / ld2;
        if (t <= eps || t >= best) continue;
        const uu = u0 + t * du, vv = v0 + t * dv, f = al + be * zc;
        if (uu * uu + vv * vv > f * f) continue;
        best = t;
        n0 = 0; n1 = 0; n2 = zc > 0 ? 1 : -1;
      }
    }
    if (best === Infinity) return -1;
    s = best;
  }
  // Normal back to model space: n = R * nl.
  n[0] = R[0][0] * n0 + R[0][1] * n1 + R[0][2] * n2;
  n[1] = R[1][0] * n0 + R[1][1] * n1 + R[1][2] * n2;
  n[2] = R[2][0] * n0 + R[2][1] * n1 + R[2][2] * n2;
  return s;
}

// Capsule (after Inigo Quilez): segment a-b, radius r.
// --- Blobs: sphere tracing over a smooth union of ellipsoids ---------------------------

function sdEll(x, y, z, r) {
  const ax = x / r[0], ay = y / r[1], az = z / r[2];
  const k0 = Math.sqrt(ax * ax + ay * ay + az * az);
  const bx = ax / r[0], by = ay / r[1], bz = az / r[2];
  const k1 = Math.sqrt(bx * bx + by * by + bz * bz);
  return k1 > 0 ? (k0 * (k0 - 1)) / k1 : -Math.min(r[0], r[1], r[2]);
}

export function blobDist(parts, x, y, z) {
  let d = Infinity;
  for (const pt of parts) {
    const dx = x - pt.c[0], dy = y - pt.c[1], dz = z - pt.c[2];
    const k = pt.k || 1e-6;
    // Skip parts too far away to change the result (cheap bound from the largest radius).
    pt.rm ??= Math.max(pt.r[0], pt.r[1], pt.r[2]);
    if (!pt.sub && d !== Infinity && Math.sqrt(dx * dx + dy * dy + dz * dz) - pt.rm - k > d) continue;
    const e = sdEll(dx, dy, dz, pt.r);
    if (pt.sub) {
      const h = Math.max(k - Math.abs(-e - d), 0) / k;
      d = Math.max(d, -e) + h * h * k * 0.25;
    } else if (d === Infinity) d = e;
    else {
      const h = Math.max(k - Math.abs(e - d), 0) / k;
      d = Math.min(d, e) - h * h * k * 0.25;
    }
  }
  return d;
}

function hitBlob(q, o, d, n, eps, mid, half) {
  const parts = q.p.parts;
  const dl = Math.hypot(d[0], d[1], d[2]);
  let t = Math.max(eps, -mid - half);
  const t1 = -mid + half;
  for (let i = 0; i < 160 && t < t1; i++) {
    const x = o[0] + d[0] * t, y = o[1] + d[1] * t, z = o[2] + d[2] * t;
    const dist = blobDist(parts, x, y, z);
    if (dist < 0.001) {
      const h = 0.0015;
      n[0] = blobDist(parts, x + h, y, z) - blobDist(parts, x - h, y, z);
      n[1] = blobDist(parts, x, y + h, z) - blobDist(parts, x, y - h, z);
      n[2] = blobDist(parts, x, y, z + h) - blobDist(parts, x, y, z - h);
      q.lastFace = -1;
      return t;
    }
    t += Math.max(dist * 0.95, 0.0006) / dl;
  }
  return -1;
}

function hitCapsule(q, o, d, n, eps) {
  const a = q.a, b = q.b, r = q.r;
  const ba0 = b[0] - a[0], ba1 = b[1] - a[1], ba2 = b[2] - a[2];
  const oa0 = o[0] - a[0], oa1 = o[1] - a[1], oa2 = o[2] - a[2];
  const baba = ba0 * ba0 + ba1 * ba1 + ba2 * ba2;
  const bard = ba0 * d[0] + ba1 * d[1] + ba2 * d[2];
  const baoa = ba0 * oa0 + ba1 * oa1 + ba2 * oa2;
  const rdoa = d[0] * oa0 + d[1] * oa1 + d[2] * oa2;
  const oaoa = oa0 * oa0 + oa1 * oa1 + oa2 * oa2;
  const rdrd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
  let s = -1;
  const A = baba * rdrd - bard * bard;
  const B = baba * rdoa - baoa * bard;
  const C = baba * oaoa - baoa * baoa - r * r * baba;
  const h = B * B - A * C;
  if (A > 1e-12 && h >= 0) {
    const t = (-B - Math.sqrt(h)) / A;
    const y = baoa + t * bard;
    if (y > 0 && y < baba && t > eps) s = t;
  }
  if (s < 0) {
    // Caps: spheres at the ends.
    for (const [cx, cy, cz] of [a, b]) {
      const p0 = o[0] - cx, p1 = o[1] - cy, p2 = o[2] - cz;
      const bq = p0 * d[0] + p1 * d[1] + p2 * d[2];
      const cq = p0 * p0 + p1 * p1 + p2 * p2 - r * r;
      const disc = bq * bq - rdrd * cq;
      if (disc < 0) continue;
      const t = (-bq - Math.sqrt(disc)) / rdrd;
      if (t > eps && (s < 0 || t < s)) s = t;
    }
    if (s < 0) return -1;
  }
  // Normal: from the closest point on the segment.
  const p0 = o[0] + s * d[0] - a[0], p1 = o[1] + s * d[1] - a[1], p2 = o[2] + s * d[2] - a[2];
  const k = Math.max(0, Math.min(1, (p0 * ba0 + p1 * ba1 + p2 * ba2) / baba));
  n[0] = p0 - k * ba0;
  n[1] = p1 - k * ba1;
  n[2] = p2 - k * ba2;
  return s;
}
