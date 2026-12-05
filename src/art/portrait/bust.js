// Portrait bust: neck, shoulders and the top (by kind), glasses, earrings and piercings.
// Same head-local metric coordinates as portrait/face.js (z = 0 at eye level).

import { ell, cyl, cap, blob } from '../geom.js';

const Z = 16; // model px per tile (the primitives take z in model px)
const E = (x, y, z, rx, ry, rz, mat, o) => ell(x, y, z * Z, rx, ry, rz * Z, mat, o);
const C2 = (a, b, r, mat, o) => cap(a[0], a[1], a[2] * Z, b[0], b[1], b[2] * Z, r, mat, o);

// A ring of capsules: center c, radius vectors e1 (side) and e2 (up), n segments.
function ring(c, e1, e2, r, mat, n = 12, from = 0, to = Math.PI * 2) {
  const pts = [];
  for (let k = 0; k <= n; k++) {
    const t = from + ((to - from) * k) / n;
    pts.push([c[0] + e1[0] * Math.cos(t) + e2[0] * Math.sin(t), c[1] + e1[1] * Math.cos(t) + e2[1] * Math.sin(t), c[2] + e1[2] * Math.cos(t) + e2[2] * Math.sin(t)]);
  }
  const out = [];
  for (let k = 0; k < n; k++) out.push(C2(pts[k], pts[k + 1], r, mat, { shine: 1, cast: false }));
  return out;
}

export function bustPrims(a, C, L) {
  const top = a.top;
  const female = a.sex === 'female';
  const b = 1 + 0.08 * (a.build === 'broad' ? 1 : a.build === 'slim' ? -1 : 0);
  const out = [];
  // Neck.
  out.push(cyl(0, -0.015, -0.4 * Z, -0.14 * Z, 0.074 * (female ? 0.88 : 1) * b, 0.07, C.skin, { top: 0.9 }));
  // Torso and shoulders: a smooth blob, colored by the top.
  const sw = (female ? 0.27 : 0.3) * b;
  const parts = [
    { c: [0, -0.02, -0.47], r: [sw * 0.9, 0.14, 0.16], k: 0 },
    { c: [-sw * 0.72, -0.03, -0.39], r: [0.13, 0.11, 0.075], k: 0.09 },
    { c: [sw * 0.72, -0.03, -0.39], r: [0.13, 0.11, 0.075], k: 0.09 },
    { c: [0, -0.03, -0.35], r: [0.15, 0.08, 0.05], k: 0.07 },
  ];
  if (female) parts.push({ c: [0, 0.09, -0.52], r: [0.17 * b, 0.07, 0.07], k: 0.06 });
  const cloth = clothTex(a, C);
  out.push(blob(parts, top === 'tank' ? C.skin : C.cloth, { tex: cloth }));
  // Collars and details.
  const neckRing = (z, rr, mat, from, to) => ring([0, -0.012, z], [rr, 0, 0], [0, rr * 0.96, 0], 0.013, mat, 14, from, to);
  if (top === 'tshirt') out.push(...neckRing(-0.335, 0.09, C.cloth));
  if (top === 'hoodie') {
    out.push(E(0, -0.1, -0.31, 0.18, 0.1, 0.075, C.cloth));
    out.push(...neckRing(-0.335, 0.095, C.cloth));
    for (const s of [-1, 1]) out.push(C2([s * 0.045, 0.1, -0.36], [s * 0.05, 0.13, -0.47], 0.006, C.inner, { cast: false }));
  }
  if (top === 'jacket') {
    for (const s of [-1, 1]) {
      out.push(C2([s * 0.065, 0.05, -0.31], [s * 0.1, 0.11, -0.43], 0.022, C.cloth));
      out.push(C2([s * 0.08, -0.05, -0.3], [s * 0.065, 0.05, -0.31], 0.022, C.cloth));
    }
  }
  out.push(...glasses(a, L));
  out.push(...jewelry(a, C, L));
  return out;
}

const fold = () => null;

// Necklines and the front details of each top on the torso blob.
function clothTex(a, C) {
  const top = a.top;
  return (f, lx, ly, lz, p, hit) => {
    const [x, y, z] = hit.p;
    const ax = Math.abs(x);
    const front = y > 0 && hit.n[1] > 0.1;
    if (top === 'tank') {
      const strap = Math.abs(ax - 0.11) < 0.02 && z > -0.52;
      const neck = ax < 0.17 ? -0.47 - 0.035 * Math.cos(((ax / 0.17) * Math.PI) / 2) : -0.58;
      return strap || z < neck ? [C.cloth, 0] : null;
    }
    if (!front) return fold(f, lx, ly, lz, p, hit);
    if (top === 'vneck' && z > -0.47 && ax < (z + 0.47) * 0.55) return ax > (z + 0.47) * 0.55 - 0.008 ? [C.cloth, -1] : [C.skin, -0.2];
    if (top === 'jacket') {
      if (ax < 0.045) return [C.inner, z > -0.39 ? -0.6 : 0];
      if (ax < 0.052) return [C.cloth, -1.2];
    }
    if (top === 'hoodie' && z < -0.6 && ax < 0.12) return [C.cloth, -0.4];
    return fold(f, lx, ly, lz, p, hit);
  };
}

// Glasses: 3D frames in front of the eyes, lenses of glass.
function glasses(a, L) {
  const g = a.glasses;
  if (g === 'none') return [];
  const out = [];
  const mat = g === 'round' ? 'metal' : 'black';
  const yG = 0.248;
  const rx = L.ew + 0.014;
  const rz = L.eh + (g === 'round' ? 0.017 : 0.013);
  for (const s of [-1, 1]) {
    const c = [s * L.ex, yG, L.eyeZ + 0.002];
    if (g === 'round') out.push(...ring(c, [rx, 0, 0], [0, 0, rz], 0.0045, mat, 16));
    else {
      const k = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]) => [c[0] + i * rx, yG, c[2] + j * rz]);
      for (let i = 0; i < 4; i++) out.push(C2(k[i], k[(i + 1) % 4], 0.0055, mat, { shine: 0.6, cast: false }));
    }
    out.push(E(c[0], yG, c[2], rx, 0.004, rz, 'glass', { alpha: g === 'sunglasses' ? 0.9 : 0.22, tex: (f, lx, ly, lz, p, hit) => (g === 'sunglasses' ? ['black', hit.p[2] > c[2] + rz * 0.3 && (hit.p[0] - c[0]) * s < 0 ? 2 : 0.5] : null) }));
    out.push(C2([s * (L.ex + rx), yG, c[2] + rz * 0.5], [s * 0.195, 0.02, c[2] + 0.01], 0.004, mat, { cast: false }));
  }
  out.push(C2([-(L.ex - rx), yG, L.eyeZ + 0.012], [L.ex - rx, yG, L.eyeZ + 0.012], 0.0045, mat, { cast: false }));
  return out;
}

// Earrings, ear piercings, and brow / nose / lip piercings.
function jewelry(a, C, L) {
  const out = [];
  const m = C.metal;
  const ball = (x, y, z, r = 0.007) => E(x, y, z, r, r, r, m, { shine: 1, cast: false });
  for (const s of [-1, 1]) {
    const ex = s * (0.19 + 0.008 * (L.es - 1) * 6);
    const lobe = [ex + s * 0.012, 0.005, -0.08 * L.es];
    switch (a.earrings) {
      case 'studs': out.push(ball(lobe[0], lobe[1] + 0.008, lobe[2], 0.008)); break;
      case 'smallHoops':
      case 'bigHoops': {
        const R = a.earrings === 'bigHoops' ? 0.034 : 0.02;
        out.push(...ring([lobe[0] + s * R * 0.3, lobe[1] + R * 0.2, lobe[2] - R], [s * R * 0.6, R * 0.8, 0], [0, 0, R], 0.0035, m, 14));
        break;
      }
      case 'dangles':
        out.push(C2(lobe, [lobe[0], lobe[1], lobe[2] - 0.03], 0.003, m, { cast: false }));
        out.push(E(lobe[0], lobe[1], lobe[2] - 0.042, 0.009, 0.009, 0.014, m, { shine: 1, cast: false }));
        break;
      default:
    }
    const rim = (t) => [ex + s * 0.02, -0.01 + 0.03 * Math.cos(t), -0.02 + 0.065 * L.es * Math.sin(t)];
    if (a.earPiercings === 'helix') out.push(ball(...rim(1.2)));
    if (a.earPiercings === 'several') for (const t of [0.6, 1.0, 1.4]) out.push(ball(...rim(t), 0.006));
    if (a.earPiercings === 'industrial') out.push(C2(rim(0.7), rim(1.9), 0.0035, m, { shine: 1, cast: false }));
  }
  const side = -1; // piercings on the person's left (the side nearer the camera)
  if (a.browPiercing === 'bar') {
    out.push(ball(side * (L.ex + 0.03), 0.19, L.browZ + 0.017, 0.006));
    out.push(ball(side * (L.ex + 0.036), 0.19, L.browZ - 0.014, 0.006));
  }
  const wing = [side * (0.035 + 0.007 * L.nw), 0.212, L.noseZ - 0.002];
  if (a.nosePiercing === 'stud') out.push(ball(...wing, 0.006));
  if (a.nosePiercing === 'ring') out.push(...ring([wing[0], wing[1] + 0.004, wing[2] - 0.01], [side * 0.006, 0.006, 0], [0, 0, 0.012], 0.0032, m, 10));
  if (a.nosePiercing === 'septum') out.push(...ring([0, 0.226, L.noseZ - 0.028], [0.012, 0, 0], [0, 0.004, 0.009], 0.0032, m, 10, Math.PI, Math.PI * 2));
  const lowLip = L.mouthZ - 0.03 * L.lt;
  if (a.lipPiercing === 'ring') out.push(...ring([side * 0.03, 0.214, lowLip + 0.004], [0, 0.008, 0], [0, 0, 0.011], 0.0032, m, 10));
  if (a.lipPiercing === 'labret') out.push(ball(0, 0.2, lowLip - 0.012, 0.006));
  if (a.lipPiercing === 'snakeBites') for (const s of [-1, 1]) out.push(ball(s * 0.03, 0.2, lowLip - 0.006, 0.006));
  return out;
}
