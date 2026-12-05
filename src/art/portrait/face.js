// Portrait head: the face is one smooth blob (cranium, jaw, cheeks, chin, nose, lips,
// ears, see geom.js `blob`), shaped by the appearance, with the eyes, brows, mouth, skin
// marks and facial hair painted on it. Head-local metric coordinates (tiles): x = side
// (+ = the person's right), y = forward, z = up; the origin is at eye level.

import { blob } from '../geom.js';
import { PEOPLE } from '../palette.js';
import { numeric } from '../../data/appearance.js';
import { noiseAt } from '../models/helpers.js';
import { hairPaint } from '../person/hair.js';

// The cranium, as the ellipsoid the hair is fitted to.
export function cranium(a) {
  return { c: [0, -0.02, 0.05], r: [0.178 * (1 + 0.04 * numeric(a, 'foreheadWidth')), 0.2, 0.2] };
}

// Measurements of the face used by the shape and the painted features.
export function faceLayout(a) {
  const n = (k) => numeric(a, k);
  const L = {
    eyeZ: 0,
    ex: 0.074 + 0.008 * n('eyeSpacing'),
    ew: 0.034 + 0.0045 * n('eyeSize'),
    eh: 0.017 + 0.003 * n('eyeSize'),
    browZ: 0.05 + 0.01 * n('browHeight'),
    noseZ: -0.064 - 0.012 * n('noseLength'),
    nw: n('noseWidth'),
    mouthZ: -0.136,
    mw: 1 + 0.18 * n('mouthWidth'),
    lt: a.lips === 'full' ? 1.35 : a.lips === 'thin' ? 0.7 : 1,
    chinZ: -0.228 - 0.018 * n('chinLength'),
    jw: 1 + 0.055 * n('jawWidth'),
    es: 1 + 0.16 * n('earSize'),
  };
  return L;
}

const P = (c, r, k = 0, sub = false) => ({ c, r, k, sub });

export function faceParts(a, L) {
  const n = (k) => numeric(a, k);
  const H = cranium(a);
  const cf = 1 + 0.12 * n('cheekFullness');
  const cb = 0.012 * n('cheekbones');
  const pointed = a.jawShape === 'pointed';
  const jw = L.jw * (pointed ? 0.93 : 1);
  const cw = 1 + 0.18 * n('chinWidth');
  const parts = [
    P(H.c, H.r),
    P([0, 0.06, 0.07], [0.15 * H.r[0] / 0.178, 0.15, 0.13], 0.05),
    P([0, 0.035, -0.095], [0.14 * jw, 0.16, 0.13], 0.07),
    P([0, 0.15, L.chinZ + 0.04], [0.05 * cw * (pointed ? 0.8 : 1), 0.055, 0.048 + 0.008 * n('chinLength')], 0.06),
    P([0, 0.17, 0.034], [0.13, 0.045, 0.03], 0.04),
  ];
  for (const s of [-1, 1]) {
    parts.push(P([s * 0.095, 0.12, -0.035 + cb], [0.062 * cf, 0.06 * cf, 0.05], 0.05));
    if (a.jawShape === 'square') parts.push(P([s * 0.108 * jw, 0.035, -0.16], [0.05, 0.07, 0.05], 0.05));
    parts.push(P([s * 0.178, -0.02, -0.03], [0.026 * L.es, 0.044 * L.es, 0.06 * L.es], 0.012));
    parts.push(P([s * L.ex, 0.205, L.eyeZ + 0.004], [0.045, 0.03, 0.03], 0.025, true));
  }
  // Nose: bridge, tip, wings (shape by type).
  const nw = L.nw;
  const button = a.noseShape === 'button';
  const wide = a.noseShape === 'wide' ? 1.3 : 1;
  parts.push(P([0, 0.205, -0.018], [0.021 + 0.004 * nw, 0.03, 0.052 + 0.008 * numeric(a, 'noseLength')], 0.03));
  parts.push(P([0, button ? 0.228 : 0.234, L.noseZ], [(0.025 + 0.006 * nw) * (button ? 1.15 : 1), 0.03, button ? 0.028 : 0.025], 0.025));
  if (a.noseShape === 'roman') parts.push(P([0, 0.226, -0.022], [0.015, 0.02, 0.024], 0.02));
  for (const s of [-1, 1]) parts.push(P([s * (0.025 + 0.007 * nw) * wide, 0.204, L.noseZ - 0.005], [0.019 * wide, 0.022, 0.017], 0.02));
  // Lips.
  parts.push(P([0, 0.205, L.mouthZ + 0.013], [0.05 * L.mw, 0.024, 0.012 * L.lt], 0.02));
  parts.push(P([0, 0.198, L.mouthZ - 0.013], [0.044 * L.mw, 0.024, 0.015 * L.lt], 0.02));
  return parts;
}

// --- Painted features ------------------------------------------------------------------

const near = (v, c, h) => Math.abs(v - c) < h;
// Distance from (x, z) to the segment a-b.
function segDist(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - t * dx, z - az - t * dz);
}

function eyeOpening(shape, ax) {
  const s = Math.max(0, 1 - ax * ax);
  switch (shape) {
    case 'round': return [Math.sqrt(s) * 1.2, -Math.sqrt(s) * 1.05];
    case 'hooded': return [Math.pow(s, 0.7) * 0.62, -Math.pow(s, 0.9) * 0.85];
    default: return [Math.pow(s, 0.7) * (1 - 0.12 * ax), -Math.pow(s, 0.9) * 0.8];
  }
}

export function faceTex(a, C, L) {
  const H = cranium(a);
  const scalp = hairPaint({ ...a, facialHair: 'none' }, C);
  const iris = PEOPLE.iris[a.eyeColor];
  const lip = C.lip;
  const tilt = a.eyeShape === 'upturned' ? 0.4 : a.eyeShape === 'downturned' ? -0.4 : 0;
  const browT = a.browThickness === 'thick' ? 0.013 : a.browThickness === 'thin' ? 0.006 : 0.009;
  const mwx = 0.05 * L.mw;
  const lashes = a.lashes === 'long';
  const fh = a.facialHair;

  const arch = (bx) => {
    switch (a.browShape) {
      case 'softArch': return 0.008 * (1 - ((bx - 0.2) / 1.3) ** 2);
      case 'highArch': return 0.016 * (1 - Math.min(1, Math.abs(bx - 0.3) / 1.1) ** 1.5);
      case 'angled': return 0.014 * (1 - Math.abs(bx - 0.45) / 1.0);
      default: return 0.002 * (bx + 1);
    }
  };
  const beardZone = (ax, z) => {
    const top = ax > 0.12 ? 0.0 : -0.085 + (ax / 0.12) * 0.085;
    const lips = ax < mwx + 0.006 && z > L.mouthZ - 0.024 && z < L.mouthZ + 0.016;
    if (fh === 'mustache') return ax < mwx + 0.012 && z > L.mouthZ + 0.008 && z < L.noseZ - 0.018;
    if (fh === 'goatee') return (ax < mwx + 0.012 && z > L.mouthZ + 0.008 && z < L.noseZ - 0.018) || (ax < 0.038 && z < L.mouthZ - 0.022);
    return z < top && !lips && !(z > L.noseZ - 0.018 && ax < 0.045);
  };

  return (f, lx, ly, lz, p, hit) => {
    const [x, y, z] = hit.p;
    const n = hit.n;
    const u = (x - H.c[0]) / H.r[0];
    const v = (z - H.c[2]) / H.r[2];
    const w = (y - H.c[1]) / H.r[1];
    const sc = scalp(u, v, w, hit);
    if (sc) return sc;
    const ax = Math.abs(x);
    const front = y > 0.04 && n[1] > 0.05;
    if (!front) return null;

    // Facial hair.
    if (fh !== 'none' && beardZone(ax, z)) {
      if (fh === 'stubble') return noiseAt(hit, 260) > 0.5 ? [C.hair, -0.4] : [C.skin, -0.35];
      return [C.hair, (C.strands ? C.strands(hit) : 0) - 0.2];
    }

    // Eyes.
    const ex = (ax - L.ex) / L.ew;
    if (Math.abs(ex) < 1.25 && near(z, L.eyeZ, L.eh * 2)) {
      const az = (z - L.eyeZ) / L.eh - tilt * ex;
      const [top, bot] = eyeOpening(a.eyeShape, Math.min(1, Math.abs(ex)));
      const inX = Math.abs(ex) < 1;
      if ((inX && az > top - 0.34 && az < top + 0.22) || (lashes && ex > 0.75 && ex < 1.25 && near(az, top + (ex - 0.75) * 0.9, 0.2))) return '#1c1418';
      if (inX && az <= top - 0.34 && az > bot) {
        const dx = ax - L.ex;
        const dz = z - L.eyeZ;
        const ri = L.eh * 0.95;
        const di = Math.hypot(dx, dz * 0.95);
        if (di < ri) {
          if (Math.hypot(dx + ri * 0.35, dz - ri * 0.35) < ri * 0.26) return '#f6f2ea';
          if (di < ri * 0.42) return iris[0];
          return az > top - 0.75 ? iris[1] : dz < -ri * 0.4 ? iris[3] : iris[2];
        }
        if (ex < -0.8) return [C.skin, 0.6];
        return az > top - 0.65 ? '#bdb6b0' : PEOPLE.eyeWhite;
      }
      if (inX && Math.abs(ex) < 0.9 && az <= bot && az > bot - 0.28) return [C.skin, -1];
      if (a.darkCircles !== 'none' && Math.abs(ex) < 0.85 && az <= bot - 0.28 && az > bot - 0.95) return [C.skin, a.darkCircles === 'heavy' ? -1 : -0.55];
    }
    // Brows (and the brow scar gap).
    const bx = (ax - L.ex) / L.ew;
    if (bx > -1.15 && bx < 1.4) {
      const t = browT * (1 - 0.45 * Math.max(0, (bx - 0.3) / 1.1));
      const line = L.browZ + arch(bx);
      if (near(z, line, t / 2)) {
        if (a.scar === 'eyebrow' && x > 0 && near(bx, 0.35, 0.16)) return [C.skin, 1];
        return [C.brow, -0.4 + (z > line ? 0.4 : 0)];
      }
    }
    // Mouth: the line between the lips, then the lips.
    const mx = x / mwx;
    if (Math.abs(mx) < 1.05) {
      const s = Math.sqrt(Math.max(0, 1 - mx * mx));
      const corner = -0.0012 * mx * mx;
      if (near(z, L.mouthZ - corner, 0.0032)) return lip ? [lip, -2] : [C.skin, -2];
      const upper = 0.015 * L.lt * s * (1 - 0.35 * Math.exp(-mx * mx * 40));
      const lower = 0.019 * L.lt * s;
      if (z > L.mouthZ && z < L.mouthZ + upper) return lip ? [lip, -0.6] : [C.skin, -0.7];
      if (z < L.mouthZ && z > L.mouthZ - lower) return lip ? [lip, 0.2] : [C.skin, -0.35];
    }
    // Nostrils.
    if (near(z, L.noseZ - 0.017, 0.0045) && near(ax, 0.017 * (1 + 0.15 * L.nw), 0.007)) return [C.skin, -2];
    // Marks.
    if (a.mole !== 'none') {
      const m = { cheek: [0.1, -0.08], lip: [-0.036, L.mouthZ + 0.02], chin: [0.026, L.chinZ + 0.03] }[a.mole];
      if (Math.hypot(x - m[0], z - m[1]) < 0.0045) return [C.skin, -2.2];
    }
    if (a.scar !== 'none' && a.scar !== 'eyebrow') {
      const S = { cheek: [-0.135, -0.025, -0.095, -0.085], lip: [0.022, L.mouthZ + 0.022, 0.017, L.mouthZ - 0.024], nose: [-0.024, -0.024, 0.024, -0.03] }[a.scar];
      if (segDist(x, z, ...S) < 0.0032) return [C.skin, 1.2];
    }
    if (a.chinCleft === 'cleft' && ax < 0.0035 && z > L.chinZ + 0.004 && z < L.chinZ + 0.03) return [C.skin, -1];
    if (a.wrinkles !== 'none') {
      if (ax < 0.075 && (near(z, L.browZ + 0.05, 0.002) || (a.wrinkles === 'deep' && near(z, L.browZ + 0.068, 0.002)))) return [C.skin, -1];
      if (a.wrinkles === 'deep' && segDist(ax, z, 0.034 + 0.006 * L.nw, L.noseZ - 0.008, mwx + 0.012, L.mouthZ - 0.01) < 0.0025) return [C.skin, -1];
    }
    if (a.blush !== 'none' && Math.hypot((ax - 0.105) / 0.045, (z + 0.072) / 0.028) < 1) {
      const px = Math.floor(x * 205), pz = Math.floor(z * 205);
      if (a.blush === 'rosy' || (px + pz) % 2 === 0) return [PEOPLE.blush, 0.4];
    }
    if (a.freckles !== 'none' && ax < 0.14 && z > -0.095 && z < -0.012 && noiseAt(hit, 300) > (a.freckles === 'many' ? 0.8 : 0.9)) return [C.skin, -1];
    return null;
  };
}

export function headBlob(a, C) {
  const L = faceLayout(a);
  return { prim: blob(faceParts(a, L), C.skin, { tex: faceTex(a, C, L), cast: false }), L };
}

