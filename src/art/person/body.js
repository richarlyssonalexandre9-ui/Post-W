// In-game person model (body, clothes, head with face), built from boxes and drawn by
// raster.js with a yaw rotation for 8 facings. Model frame: x = side, y = forward, z up;
// feet at z = 0. Sizes in tiles (x, y) and pixels (z). Stylized proportions: a big head
// (9 px) and limbs at least 2 px thick, so the figure reads well at 1x.

import { box as B } from '../raster.js';
import { RAMPS, PEOPLE } from '../palette.js';
import { numeric } from '../../data/appearance.js';

export const HEAD = { hx: 0.14, y0: -0.12, y1: 0.14, h: 9 };

// Pose for an animation frame: leg/arm swing, foot lift, body bob, run lean.
export function pose(anim, frame, frames) {
  if (anim === 'idle') return { legL: 0, legR: 0, liftL: 0, liftR: 0, bob: 0, armL: 0, armR: 0, lean: 0, run: false };
  const run = anim === 'run';
  const phi = (frame / frames) * Math.PI * 2;
  const sw = Math.sin(phi);
  const stride = run ? 0.11 : 0.075;
  const lift = run ? 2.5 : 1.5;
  const arm = stride * (run ? 0.6 : 0.8);
  return {
    legL: sw * stride,
    legR: -sw * stride,
    liftL: Math.max(0, Math.cos(phi)) * lift,
    liftR: Math.max(0, -Math.cos(phi)) * lift,
    bob: Math.round((1 - Math.abs(sw)) * (run ? 1.4 : 1)), // highest when the legs pass
    armL: -sw * arm,
    armR: sw * arm,
    lean: run ? 0.025 : 0,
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

const sole = (f, lx, ly, lz) => (f !== 'top' && lz < 0.8 ? 'black' : null);

// Face on the head's front ('py') and, in profile views, an eye and mouth on the side.
function faceTex(a, C, view) {
  const lipCol = C.lip ? C.lip : C.skin;
  const lipShade = C.lip ? 0 : -1;
  const thick = a.browThickness === 'thick';
  const blush = a.blush !== 'none';
  return (f, lx, ly, lz) => {
    const row = Math.floor(lz);
    if (f === 'py') {
      const m = HEAD.hx; // face center (lx runs 0..2*hx)
      const d = Math.abs(lx - m);
      const ex = Math.abs(d - 0.062);
      if (row === 4 && ex < 0.03) return [C.eye, -1];
      if ((row === 6 || (thick && row === 5 && ex < 0.03)) && d > 0.025 && d < 0.105) return [C.brow, -1];
      if (row === 2 && d < 0.04) return [lipCol, lipShade];
      if (row === 3 && blush && Math.abs(d - 0.1) < 0.025) return [PEOPLE.blush, 0];
      return null;
    }
    // Profile views only (front face edge-on): eye, brow and mouth near the front edge.
    if (view === 'profile' && (f === 'px' || f === 'nx') && ly > HEAD.y1 - HEAD.y0 - 0.045) {
      if (row === 4) return [C.eye, -1];
      if (row === 6) return [C.brow, -1];
      if (row === 2) return [lipCol, lipShade];
    }
    return null;
  };
}

// Returns the boxes of the body, clothes and head (hair and accessories: person/hair.js).
export function bodyBoxes(a, C, P, view) {
  const female = a.sex === 'female';
  const build = numeric(a, 'build');
  const sh = (female ? 0.13 : 0.15) + 0.015 * build; // shoulder half-width
  const waist = (female ? 0.105 : 0.12) + 0.012 * build;
  const hip = (female ? 0.13 : 0.115) + 0.01 * build;
  const dep = 0.075 + 0.01 * build; // torso half-depth
  const aw = (female ? 0.068 : 0.078) + 0.008 * build; // arm thickness
  const legX = female ? 0.064 : 0.06; // leg centers
  const lw = 0.05; // leg half-width
  const b = P.bob;
  const L = P.lean;
  const top = a.top;
  const longSleeves = top === 'hoodie' || top === 'jacket';
  const out = [];

  // Legs and shoes.
  for (const [s, off, lift] of [[-1, P.legL, P.liftL], [1, P.legR, P.liftR]]) {
    const cx = s * legX;
    out.push(B(cx - lw - 0.004, -0.06 + off, lift, cx + lw + 0.004, 0.095 + off, lift + 2.5, C.shoe, sole));
    out.push(B(cx - lw + 0.004, -0.048 + off, lift + 2.5, cx + lw - 0.004, 0.048 + off, 7 + lift * 0.5, C.pants));
    out.push(B(cx - lw, -0.052 + off * 0.55, 6.5, cx + lw, 0.052 + off * 0.55, 11 + b, C.pants));
  }
  const belt = (f, lx, ly, lz, bx) => (lz > bx.z1 - bx.z0 - 1 ? -1 : null);
  out.push(B(-hip, -dep * 0.9, 9.5 + b, hip, dep * 0.9, 12.5 + b, C.pants, belt));

  // Torso (with the details of each kind of top on its front face).
  const front = (f, lx, ly, lz, bx) => {
    if (f !== 'py') return null;
    const mid = (bx.x1 - bx.x0) / 2;
    const d = Math.abs(lx - mid);
    const h = bx.z1 - bx.z0;
    if (top === 'vneck' && bx.upper && d < (lz - (h - 3.5)) * 0.014) return [C.skin, 0];
    if (top === 'jacket') {
      if (d < 0.022) return [C.inner, 0];
      if (d < 0.034) return -1;
    }
    if (top === 'hoodie' && bx.upper && lz < 3 && Math.abs(d - 0.03) < 0.01) return [C.cloth, 2];
    return null;
  };
  const lower = B(-waist, -dep + L, 12.5 + b, waist, dep + L, 16 + b, C.cloth, front);
  const upper = B(-sh, -dep + L, 16 + b, sh, dep + L, top === 'tank' ? 20 + b : 21 + b, C.cloth, front);
  upper.upper = true;
  out.push(lower, upper);
  if (top === 'tank') {
    // Bare shoulders with straps.
    const straps = (f, lx) => (Math.abs(Math.abs(lx - sh) - 0.065) < 0.022 ? [C.cloth, 0] : null);
    out.push(B(-sh, -dep + L, 20 + b, sh, dep + L, 21 + b, C.skin, straps));
  }
  if (female) out.push(B(-sh + 0.04, dep + L, 16.5 + b, sh - 0.04, dep + 0.025 + L, 19.5 + b, C.cloth));
  if (top === 'hoodie') out.push(B(-0.09, -dep - 0.04 + L, 19.5 + b, 0.09, -dep + 0.015 + L, 23.5 + b, C.cloth)); // hood
  if (top === 'jacket') {
    out.push(B(-0.095, -dep + 0.005 + L, 20.5 + b, -0.045, dep + 0.01 + L, 22 + b, C.cloth)); // collar
    out.push(B(0.045, -dep + 0.005 + L, 20.5 + b, 0.095, dep + 0.01 + L, 22 + b, C.cloth));
  }

  // Arms: sleeve, forearm, hand. Running bends the forearms forward.
  for (const [s, off] of [[-1, P.armL], [1, P.armR]]) {
    const x0 = s > 0 ? sh : -sh - aw;
    const x1 = s > 0 ? sh + aw : -sh;
    const yo = off + L;
    const sleeveTo = top === 'tank' ? 21 : longSleeves ? 16 : 18.5;
    if (top !== 'tank') out.push(B(x0, -0.042 + yo * 0.5, sleeveTo + b, x1, 0.042 + yo * 0.5, 21 + b, C.cloth));
    if (sleeveTo > 16) out.push(B(x0 + 0.005, -0.038 + yo * 0.5, 16 + b, x1 - 0.005, 0.038 + yo * 0.5, sleeveTo + b, C.skin));
    const fore = longSleeves ? C.cloth : C.skin;
    if (P.run) {
      out.push(B(x0 + 0.004, 0 + yo * 0.6, 14 + b, x1 - 0.004, 0.085 + yo * 0.6, 17 + b, fore));
      out.push(B(x0 + 0.008, 0.08 + yo * 0.6, 14.5 + b, x1 - 0.008, 0.12 + yo * 0.6, 16.5 + b, C.skin));
    } else {
      out.push(B(x0 + 0.004, -0.038 + yo, 11.5 + b, x1 - 0.004, 0.038 + yo, 16 + b, fore));
      out.push(B(x0 + 0.008, -0.034 + yo * 1.1, 9.8 + b, x1 - 0.008, 0.034 + yo * 1.1, 11.5 + b, C.skin));
    }
  }

  // Neck, head, nose, ears.
  const hz = 22 + b;
  const hl = L * 1.2;
  out.push(B(-0.04, -0.035 + L, 21 + b, 0.04, 0.035 + L, hz, C.skin));
  out.push(B(-HEAD.hx, HEAD.y0 + hl, hz, HEAD.hx, HEAD.y1 + hl, hz + HEAD.h, C.skin, faceTex(a, C, view)));
  out.push(B(-0.02, HEAD.y1 + hl, hz + 3, 0.02, HEAD.y1 + 0.02 + hl, hz + 4.5, C.skin));
  const ear = 0.016 * (1 + numeric(a, 'earSize') * 0.4);
  out.push(B(-HEAD.hx - ear, -0.02 + hl, hz + 3, -HEAD.hx, 0.04 + hl, hz + 5.5, C.skin));
  out.push(B(HEAD.hx, -0.02 + hl, hz + 3, HEAD.hx + ear, 0.04 + hl, hz + 5.5, C.skin));
  return { boxes: out, headZ: hz, headY: hl };
}
