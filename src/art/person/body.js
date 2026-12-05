// In-game person model: a jointed body made of capsules and ellipsoids (see geom.js),
// rasterized by raster.js with a yaw rotation for 8 facings. Model frame: x = side
// (+x = the person's right), y = forward, z up; feet at z = 0. x, y in tiles, z in model
// px (1/16 tile). Stylized proportions: a big round head and sturdy limbs, so the figure
// reads well at 1x. The head, face and hair are in person/head.js and person/hair.js.

import { ell, cyl, cap } from '../geom.js';
import { RAMPS, PEOPLE } from '../palette.js';
import { numeric } from '../../data/appearance.js';
import { noiseAt } from '../models/helpers.js';

const ZU = 16;
// Limb lengths (tiles) and joint heights.
const THIGH = 0.29;
const SHIN = 0.28;
const ANKLE = 1.3 / ZU;
const TORSO = 7.8 / ZU; // hip joint to shoulder line
const UPPER_ARM = 0.27;
const FOREARM = 0.235;

// Joint angles for an animation frame (radians). th: leg swing (forward +), kn: knee bend,
// ar: arm swing, el: elbow bend, lean: torso lean forward.
export function pose(anim, frame, frames) {
  if (anim === 'idle') {
    return { thL: 0.04, thR: -0.03, knL: 0.08, knR: 0.05, arL: 0.06, arR: 0.03, elL: 0.22, elR: 0.18, lean: 0, ab: 0.1, run: false };
  }
  const run = anim === 'run';
  const phi = (frame / frames) * Math.PI * 2;
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const A = run ? 0.62 : 0.4;
  const K = run ? 1.55 : 0.8;
  return {
    thL: A * s,
    thR: -A * s,
    knL: 0.08 + K * Math.max(0, c),
    knR: 0.08 + K * Math.max(0, -c),
    arL: -A * (run ? 1.1 : 0.9) * s,
    arR: A * (run ? 1.1 : 0.9) * s,
    elL: run ? 1.35 : 0.25 + 0.25 * Math.max(0, -s),
    elR: run ? 1.35 : 0.25 + 0.25 * Math.max(0, s),
    lean: run ? 0.14 : 0.04,
    ab: run ? 0.16 : 0.12,
    run,
  };
}

// Colors for a person, from the appearance (same keys as the character creator).
export function personColors(a) {
  const skin = PEOPLE.skin[a.skin];
  const hair = PEOPLE.hair[a.hairColor];
  return {
    skin,
    hair,
    brow: a.browColor === 'matchHair' ? hair : PEOPLE.hair[a.browColor] || hair,
    eye: PEOPLE.iris[a.eyeColor],
    lip: a.lipColor === 'natural' ? null : PEOPLE.lips[a.lipColor],
    cloth: PEOPLE.cloth[a.topColor],
    metal: PEOPLE.metal[a.metal],
    pants: RAMPS.jeans,
    shoe: RAMPS.shoe,
    inner: RAMPS.white,
  };
}

const add = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
// Capsule between two metric points (z converted back to model px).
const capM = (p, q, r, mat, o) => cap(p[0], p[1], p[2] * ZU, q[0], q[1], q[2] * ZU, r, mat, o);
const ellM = (p, rx, ry, rz, mat, o) => ell(p[0], p[1], p[2] * ZU, rx, ry, rz * ZU, mat, o);

// Leg (hip joint -> knee -> ankle) for swing th and knee bend kn.
function legJoints(hip, th, kn) {
  const knee = add(hip, [0, Math.sin(th), -Math.cos(th)], THIGH);
  const ankle = add(knee, [0, Math.sin(th - kn), -Math.cos(th - kn)], SHIN);
  return { knee, ankle };
}

// Returns { prims, head } — head: the head ellipsoid { c: [x, y, z(metric)], r: [rx, ry, rz] }.
export function bodyPrims(a, C, P) {
  const female = a.sex === 'female';
  const build = numeric(a, 'build');
  const shX = (female ? 0.13 : 0.152) + 0.014 * build; // shoulder joints
  const waist = (female ? 0.085 : 0.098) + 0.01 * build;
  const chest = (female ? 0.112 : 0.13) + 0.014 * build;
  const hipW = (female ? 0.112 : 0.1) + 0.01 * build;
  const dep = 0.078 + 0.008 * build;
  const legX = female ? 0.066 : 0.064;
  const thighR = (female ? 0.066 : 0.064) + 0.005 * build;
  const shinR = 0.054 + 0.003 * build;
  const armR = (female ? 0.042 : 0.047) + 0.005 * build;
  const top = a.top;
  const longSleeves = top === 'hoodie' || top === 'jacket';
  const out = [];

  // Hip height: the lower foot stands on the floor (gives the walk its natural bob).
  const reach = (th, kn) => THIGH * Math.cos(th) + SHIN * Math.cos(th - kn);
  let hipZ = ANKLE + Math.max(reach(P.thL, P.knL), reach(P.thR, P.knR));
  if (P.run) hipZ += 0.03;
  hipZ = Math.round(hipZ * ZU * 2) / (ZU * 2); // whole art pixels: the face doesn't shimmer
  const lean = P.lean;
  const lo = (z) => (z - hipZ) * Math.sin(lean); // forward offset of the upper body at height z

  // Legs and shoes.
  const jeans = (f, lx, ly, lz, p, hit) => (noiseAt(hit, 80) > 0.9 ? 0.6 : null);
  for (const [s, th, kn] of [[1, P.thR, P.knR], [-1, P.thL, P.knL]]) {
    const hip = [s * legX, 0, hipZ];
    const { knee, ankle } = legJoints(hip, th, kn);
    out.push(capM(add(hip, [0, 0, 1], 0.02), knee, thighR, C.pants, { tex: jeans }));
    out.push(capM(knee, ankle, shinR, C.pants, { tex: jeans }));
    // Shoe: toe follows the shin a little (toe-off), sole at the ankle's height minus ANKLE.
    const pitch = Math.max(-0.5, Math.min(0.5, (th - kn) * 0.6));
    const fwd = [0, Math.cos(pitch), Math.sin(pitch)];
    const heel = add([ankle[0], ankle[1], ankle[2] - ANKLE * 0.45], fwd, -0.035);
    const toe = add(heel, fwd, 0.12);
    out.push(capM(heel, toe, 0.05, C.shoe, { tex: (f, lx, ly, lz) => (lz < 0.55 ? ['white', -0.3] : null) }));
  }

  // Pelvis, torso and shoulders.
  const zHip = hipZ * ZU;
  const zSh = zHip + TORSO * ZU;
  out.push(ell(0, lo(hipZ + 0.06), zHip + 1, hipW, dep * 0.95, 2.6, C.pants));
  out.push(cyl(0, lo(hipZ + 0.12), zHip + 1.2, zHip + 2.4, waist + 0.012, dep * 0.95 + 0.004, 'black'));
  const torsoTex = clothFront(a, C, zHip, zSh);
  out.push(cyl(0, lo(hipZ + 0.25), zHip + 2.2, zSh - 1.4, waist, dep * 0.9, C.cloth, { top: chest / waist, tex: torsoTex }));
  out.push(cap(-shX + 0.03, lo(hipZ + TORSO), zSh - 1.6, shX - 0.03, lo(hipZ + TORSO), zSh - 1.6, 0.065, C.cloth, { tex: torsoTex }));
  if (female) out.push(ell(0, lo(hipZ + 0.4) + dep * 0.55, zSh - 4.2, chest * 0.82, 0.055, 2, C.cloth, { tex: torsoTex }));
  if (top === 'hoodie') out.push(ell(0, lo(hipZ + TORSO) - dep * 0.95, zSh - 0.4, 0.1, 0.06, 2.6, C.cloth));
  if (top === 'jacket') {
    for (const s of [-1, 1]) out.push(cap(s * 0.05, lo(hipZ + TORSO) + 0.02, zSh - 0.6, s * 0.1, lo(hipZ + TORSO) - 0.04, zSh + 0.4, 0.028, C.cloth));
  }

  // Arms: upper arm (sleeve), forearm, hand.
  for (const [s, ar, el] of [[1, P.arR, P.elR], [-1, P.arL, P.elL]]) {
    const sh = [s * shX, lo(hipZ + TORSO), (zSh - 1.4) / ZU];
    const ab = P.ab;
    const dir1 = [s * Math.sin(ab), Math.sin(ar) * Math.cos(ab), -Math.cos(ar) * Math.cos(ab)];
    const elbow = add(sh, dir1, UPPER_ARM);
    const dir2 = [s * Math.sin(ab) * 0.6, Math.sin(ar + el), -Math.cos(ar + el)];
    const wrist = add(elbow, dir2, FOREARM);
    if (top === 'tank') out.push(capM(sh, elbow, armR, C.skin));
    else if (longSleeves) out.push(capM(sh, elbow, armR + 0.006, C.cloth));
    else {
      const mid = add(sh, dir1, UPPER_ARM * 0.55);
      out.push(capM(sh, mid, armR + 0.01, C.cloth));
      out.push(capM(mid, elbow, armR - 0.002, C.skin));
    }
    if (longSleeves) {
      const cuff = add(elbow, dir2, FOREARM * 0.82);
      out.push(capM(elbow, cuff, armR, C.cloth));
      out.push(capM(cuff, wrist, armR - 0.008, C.skin));
    } else out.push(capM(elbow, wrist, armR - 0.006, C.skin));
    out.push(ellM(add(wrist, dir2, 0.035), 0.044, 0.04, 0.055, C.skin));
  }

  // Neck; the head sits on it.
  const neckTop = zSh + 1.6;
  out.push(cyl(0, lo(hipZ + TORSO + 0.05), zSh - 1.5, neckTop, 0.042, 0.04, C.skin));
  const headR = [0.205, 0.195, 5.4 / ZU];
  const head = { c: [0, lo(hipZ + TORSO + 0.3) + 0.012, neckTop / ZU + headR[2] * 0.82], r: headR };
  return { prims: out, head };
}

// Details on the front of the top (by kind): V-neck, jacket opening, hoodie pocket/strings,
// tank straps.
function clothFront(a, C, zHip, zSh) {
  const top = a.top;
  return (f, lx, ly, lz, p, hit) => {
    const n = hit.n;
    const P = hit.p;
    const z = P[2] * ZU;
    const x = Math.abs(P[0]);
    if (top === 'tank') {
      if (z > zSh - 4 && Math.abs(x - 0.07) > 0.022 && (n[1] > 0.2 || n[1] < -0.2 || z > zSh - 2.2)) return [C.skin, 0];
      return null;
    }
    if (n[1] < 0.35) return null; // front only
    if (top === 'vneck' && z > zSh - 3.2 && x < (z - (zSh - 3.2)) * 0.022) return [C.skin, 0];
    if (top === 'tshirt' && z > zSh - 1.4 && x < 0.045) return [C.skin, 0];
    if (top === 'jacket') {
      if (x < 0.024) return [C.inner, z > zSh - 2 ? -0.5 : 0];
      if (x < 0.032) return -1;
      if (Math.abs(x - 0.07) < 0.008 && z < zHip + 4.5 && z > zHip + 3.5) return -1;
    }
    if (top === 'hoodie') {
      if (z < zHip + 5 && z > zHip + 2.8 && x < 0.07) return z > zHip + 4.6 || x > 0.062 ? -1 : 0.4; // pocket
      if (z > zSh - 3.6 && z < zSh - 1 && Math.abs(x - 0.03) < 0.007) return [C.inner, 0]; // strings
    }
    return null;
  };
}
