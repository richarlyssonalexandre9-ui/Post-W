// In-game person: the head (an ellipsoid) with the face painted on it, ears, nose,
// glasses and earrings. Face features are placed in normalized head coordinates:
// u = side (+ = the person's right), v = up, w = forward, each in -1..1 on the surface.
// Hair painted on the scalp and the facial hair come from person/hair.js.

import { ell, cap } from '../geom.js';
import { PEOPLE, RAMPS } from '../palette.js';
import { numeric } from '../../data/appearance.js';
import { noiseAt } from '../models/helpers.js';
import { hairPaint } from './hair.js';

const ZU = 16;
const near = (v, c, h) => Math.abs(v - c) < h;

// The face texture: returns a tex callback for the head ellipsoid.
function faceTex(a, C, H) {
  const ue = 0.36 + 0.05 * numeric(a, 'eyeSpacing');
  const eyeTop = 0.1 + 0.035 * numeric(a, 'eyeSize');
  const eyeW = 0.12 + 0.025 * numeric(a, 'eyeSize');
  const vb = 0.3 + 0.06 * numeric(a, 'browHeight');
  const browH = a.browThickness === 'thick' ? 0.1 : a.browThickness === 'thin' ? 0.05 : 0.075;
  const mouthW = 0.11 + 0.035 * numeric(a, 'mouthWidth');
  const lipH = a.lips === 'full' ? 0.07 : a.lips === 'thin' ? 0.035 : 0.05;
  const lip = C.lip || C.skin;
  const hair = hairPaint(a, C);
  const glasses = a.glasses;
  const frame = glasses === 'round' ? RAMPS.metal : RAMPS.black;

  const glassesAt = (u, v, w) => {
    if (glasses === 'none') return null;
    const du = Math.abs(u) - ue;
    const dv = v + 0.02;
    if (w > 0.3) {
      const d = glasses === 'round' ? Math.hypot(du / 0.2, dv / 0.18) : Math.max(Math.abs(du) / 0.21, Math.abs(dv) / 0.16);
      if (d < 1 && d > (glasses === 'round' ? 0.72 : 0.76)) return [frame, 0];
      if (d <= 0.76 && glasses === 'sunglasses') return ['black', dv > 0.06 && du < 0 ? 1.4 : 0.6];
      if (Math.abs(u) < ue - 0.18 && near(dv, 0.06, 0.035)) return [frame, 0]; // bridge
    }
    if (w <= 0.45 && w > -0.5 && Math.abs(u) > 0.72 && near(v, 0.06, 0.04)) return [frame, 0]; // temples
    return null;
  };

  return (f, lx, ly, lz, p, hit) => {
    const P = hit.p;
    const u = (P[0] - H.c[0]) / H.r[0];
    const w = (P[1] - H.c[1]) / H.r[1];
    const v = (P[2] - H.c[2]) / H.r[2];
    const g = glassesAt(u, v, w);
    if (g) return g;
    const hr = hair(u, v, w, hit);
    if (hr) return hr;
    if (w < 0.25) return null;
    const au = Math.abs(u);
    // Eyes: a dark lash line over the iris.
    if (near(au, ue, eyeW) && v < eyeTop && v > -0.13) {
      if (v > eyeTop - 0.075) return [C.eye, -1.6];
      return [C.eye, au < ue ? 0.2 : -0.4];
    }
    // Brows (arched shapes rise in the middle).
    const arch = a.browShape === 'highArch' ? 0.06 : a.browShape === 'softArch' ? 0.03 : a.browShape === 'angled' ? (au - ue) * -0.25 : 0;
    const bTop = vb + arch * (1 - Math.min(1, Math.abs(au - ue) / 0.17));
    if (near(au, ue + 0.02, 0.17) && v < bTop && v > bTop - browH) return [C.brow, -0.8];
    // Mouth.
    if (au < mouthW && v < -0.47 + lipH && v > -0.53 - lipH * 0.6) {
      if (!C.lip) return [C.skin, v > -0.5 ? -1 : -0.3];
      return [lip, v > -0.5 ? -0.4 : 0.4];
    }
    // Nostril shadow, blush, freckles, dark circles.
    if (au < 0.06 && v < -0.22 && v > -0.3) return -0.9;
    if (a.blush !== 'none' && near(au, 0.58, 0.11) && near(v, -0.24, 0.08)) return [PEOPLE.blush, a.blush === 'rosy' ? 0.4 : 1];
    if (a.freckles !== 'none' && au > 0.16 && au < 0.72 && near(v, -0.14, 0.12) && noiseAt(hit, 90) > (a.freckles === 'many' ? 0.72 : 0.84)) return -0.9;
    if (a.darkCircles === 'heavy' && near(au, ue, eyeW) && near(v, -0.18, 0.04)) return -0.7;
    return null;
  };
}

// Head, face, ears, nose, glasses and earrings. H: the head ellipsoid from body.js.
export function headPrims(a, C, H) {
  const [cx, cy, cz] = H.c;
  const [rx, ry, rz] = H.r;
  const out = [ell(cx, cy, cz * ZU, rx, ry, rz * ZU, C.skin, { tex: faceTex(a, C, H) })];
  // Nose: a small bump that catches the light.
  const nl = numeric(a, 'noseLength');
  const nw = numeric(a, 'noseWidth');
  out.push(ell(cx, cy + ry * 0.93, (cz - rz * 0.12) * ZU, 0.024 + 0.006 * nw, 0.03, (0.055 + 0.012 * nl) * ZU, C.skin));
  // Ears (hidden under long hair).
  const hidden = ['bob', 'long', 'afro'].includes(a.hairStyle);
  const es = 1 + numeric(a, 'earSize') * 0.22;
  for (const s of [-1, 1]) {
    const ex = cx + s * rx * 0.96;
    const ez = (cz - rz * 0.08) * ZU;
    if (!hidden) out.push(ell(ex, cy - 0.01, ez, 0.026, 0.045 * es, 1.25 * es, C.skin));
    // Earrings hang under the earlobe.
    const lobe = [ex + s * 0.012, cy, ez - 1.3 * es];
    const m = C.metal;
    switch (a.earrings) {
      case 'studs':
        out.push(ell(lobe[0], lobe[1] + 0.012, lobe[2], 0.014, 0.014, 0.25, m, { shine: 1 }));
        break;
      case 'smallHoops':
      case 'bigHoops': {
        const R = a.earrings === 'bigHoops' ? 0.05 : 0.03;
        const pts = [];
        for (let k = 0; k <= 8; k++) {
          const t = (k / 8) * Math.PI * 2;
          pts.push([lobe[0], lobe[1] + Math.sin(t) * R, lobe[2] - (1 - Math.cos(t)) * R * ZU]);
        }
        for (let k = 0; k < 8; k++) out.push(cap(...pts[k], ...pts[k + 1], 0.008, m, { shine: 1, cast: false }));
        break;
      }
      case 'dangles':
        out.push(cap(lobe[0], lobe[1], lobe[2], lobe[0], lobe[1], lobe[2] - 1.4, 0.007, m, { cast: false }));
        out.push(ell(lobe[0], lobe[1], lobe[2] - 1.8, 0.018, 0.018, 0.4, m, { shine: 1 }));
        break;
      default:
    }
  }
  return out;
}
