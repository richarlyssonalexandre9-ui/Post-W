// Portrait: eyes, eyebrows, nose, mouth, cheeks, skin marks, glasses, piercings, earrings.

import { CX } from './buffer.js';
import { PEOPLE, RAMPS } from '../palette.js';

// Absolute x of a pixel `dx` away from the axis, on side -1 (left) or +1 (right).
const sx = (side, dx) => (side < 0 ? CX - 1 - dx : CX + dx);

export function drawEyes(b, a, G, skin, iris) {
  const y = G.eyeY;
  const inner = G.eyeIn;
  const outer = inner + G.eyeW - 1;
  const lid = skin[0];
  const white = PEOPLE.eyeWhite;
  const two = a.eyeShape === 'round' || G.n('eyeSize') >= 0; // two rows of eye white

  for (const side of [-1, 1]) {
    const px = (dx, yy, c) => b.set(sx(side, dx), yy, c, skin, 'eye');

    // Eye white.
    const w0 = a.eyeShape === 'round' ? inner : inner + 1;
    const w1 = a.eyeShape === 'round' ? outer : outer - 1;
    for (let dx = w0; dx <= w1; dx++) px(dx, y, white);
    if (two && a.eyeShape !== 'hooded') for (let dx = w0 + 1; dx <= w1 - 1; dx++) px(dx, y + 1, white);

    // Upper lid (and its shape).
    for (let dx = inner + 1; dx <= outer; dx++) {
      let ly = y - 1;
      const outerPart = dx >= outer - 1;
      if (a.eyeShape === 'upturned' && outerPart) ly = y - 2;
      if (a.eyeShape === 'downturned' && outerPart) ly = y;
      px(dx, ly, lid);
    }
    if (a.eyeShape === 'almond' || a.eyeShape === 'hooded') px(outer, y, lid);
    if (a.eyeShape === 'round') {
      px(inner, y, lid);
      px(outer, y, lid);
    }
    if (a.eyeShape === 'hooded') for (let dx = inner + 1; dx <= outer; dx++) px(dx, y - 2, skin[2]);
    if (a.lashes === 'long') {
      px(outer + 1, y - (a.eyeShape === 'upturned' ? 3 : 2), lid);
      px(outer, y - (a.eyeShape === 'upturned' ? 3 : 2), lid);
    }

    // Iris: 2x2 (catchlight, pupil, iris). Same gaze direction on both eyes.
    const ix = inner + Math.floor((G.eyeW - 2) / 2);
    const xs = [sx(side, ix), sx(side, ix + 1)].sort((p, q) => p - q);
    b.set(xs[0], y, RAMPS.white[4], skin, 'eye'); // catchlight
    b.set(xs[1], y, iris[0], skin, 'eye');
    if (two && a.eyeShape !== 'hooded') {
      b.set(xs[0], y + 1, iris[2], skin, 'eye');
      b.set(xs[1], y + 1, iris[1], skin, 'eye');
    } else {
      b.set(xs[0], y, iris[3], skin, 'eye');
    }
    if (G.n('eyeSize') > 0) b.set(xs[1] + 1, y, iris[2], skin, 'eye');

    // Lower lid and dark circles.
    const low = two && a.eyeShape !== 'hooded' ? y + 2 : y + 1;
    for (let dx = inner + 1; dx <= outer - 1; dx++) px(dx, low, skin[2]);
    if (a.darkCircles !== 'none') {
      for (let dx = inner + 1; dx <= outer - 1; dx++) px(dx, low + 1, a.darkCircles === 'heavy' ? skin[1] : skin[2]);
      if (a.darkCircles === 'heavy') for (let dx = inner + 2; dx <= outer - 2; dx++) px(dx, low + 2, skin[2]);
    }
  }
}

export function drawBrows(b, a, G, skin, hair) {
  const ramp = a.browColor === 'matchHair' ? hair : PEOPLE.hair[a.browColor] || hair;
  const inner = G.eyeIn - 1;
  const outer = G.eyeIn + G.eyeW;
  const thick = { thin: 1, medium: 2, thick: 3 }[a.browThickness];
  for (const side of [-1, 1]) {
    for (let dx = inner; dx <= outer; dx++) {
      const t = (dx - inner) / (outer - inner);
      let off = 0;
      if (a.browShape === 'softArch') off = t > 0.35 && t < 0.85 ? -1 : 0;
      if (a.browShape === 'highArch') off = t > 0.55 && t < 0.8 ? -2 : t > 0.25 && t < 0.95 ? -1 : 1;
      if (a.browShape === 'angled') off = t < 0.7 ? -Math.round(t * 3) : Math.round((t - 0.7) * 10) - 2;
      const y = G.browY + off;
      b.set(sx(side, dx), y, ramp[1], skin, 'brow');
      const rows = thick === 3 ? 2 : thick === 2 && t < 0.6 ? 2 : 1;
      if (rows === 2) b.set(sx(side, dx), y + 1, ramp[2], skin, 'brow');
      if (thick === 3 && t < 0.3) b.set(sx(side, dx), y - 1, ramp[2], skin, 'brow');
    }
  }
  if (a.browPiercing === 'bar') {
    const m = PEOPLE.metal[a.metal];
    b.set(sx(1, outer), G.browY - 2, m[3], skin, 'brow');
    b.set(sx(1, outer), G.browY + 2, m[3], skin, 'brow');
  }
}

export function drawNose(b, a, G, skin) {
  const tip = G.noseTip;
  const nw = 2 + G.n('noseWidth') + (a.noseShape === 'wide' ? 1 : 0);
  // Bridge shadow on the right of the axis.
  for (let y = G.eyeY + 1; y <= tip - 2; y++) b.set(CX, y, skin[2], skin, 'nose');
  if (a.noseShape === 'roman') {
    b.set(CX, G.eyeY + 3, skin[1], skin, 'nose');
    b.set(CX + 1, G.eyeY + 4, skin[2], skin, 'nose');
  }
  // Tip highlight, wings, nostrils and the shadow under the nose.
  b.set(CX - 1, tip - 1, skin[4], skin, 'nose');
  if (a.noseShape === 'button') b.set(CX - 2, tip - 1, skin[4], skin, 'nose');
  b.set(CX + nw - 1, tip - 1, skin[2], skin, 'nose');
  for (let dx = 0; dx < nw; dx++) b.sym(dx, tip, skin[2], skin, 'nose');
  b.set(CX - nw, tip, skin[1], skin, 'nose');
  b.set(CX + nw - 1, tip, skin[1], skin, 'nose');
  if (a.noseShape === 'wide') {
    b.set(CX - nw - 1, tip, skin[2], skin, 'nose');
    b.set(CX + nw, tip, skin[2], skin, 'nose');
  }
  for (let dx = 0; dx < nw - 1; dx++) b.sym(dx, tip + 1, skin[2], skin, 'nose');

  const m = PEOPLE.metal[a.metal];
  if (a.nosePiercing === 'stud') b.set(CX - nw - 1, tip - 1, m[4], skin, 'nose');
  if (a.nosePiercing === 'ring') {
    b.set(CX - nw - 1, tip, m[3], skin, 'nose');
    b.set(CX - nw - 1, tip + 1, m[2], skin, 'nose');
  }
  if (a.nosePiercing === 'septum') {
    b.set(CX - 1, tip + 1, m[3], skin, 'nose');
    b.set(CX, tip + 1, m[3], skin, 'nose');
  }
}

export function drawMouth(b, a, G, skin) {
  const y = G.mouthY;
  const mw = 4 + G.n('mouthWidth');
  const lip = a.lipColor === 'natural' ? [skin[0], skin[1], skin[2], skin[2], skin[3]] : PEOPLE.lips[a.lipColor];
  const line = a.lipColor === 'natural' ? skin[0] : lip[0];
  const upper = a.lipColor === 'natural' ? skin[1] : lip[2];
  const lower = a.lipColor === 'natural' ? skin[2] : lip[3];

  for (let dx = 0; dx < mw; dx++) b.sym(dx, y, line, skin, 'mouth');
  b.sym(mw, y, skin[2], skin, 'mouth');
  let bottom = y;
  if (a.lips === 'thin') {
    for (let dx = 0; dx < mw - 2; dx++) b.sym(dx, y + 1, lower, skin, 'mouth');
    bottom = y + 1;
  } else {
    for (let dx = 0; dx < mw - 1; dx++) b.sym(dx, y - 1, upper, skin, 'mouth');
    for (let dx = 0; dx < mw - 1; dx++) b.sym(dx, y + 1, lower, skin, 'mouth');
    bottom = y + 1;
    if (a.lips === 'full') {
      for (let dx = 1; dx < mw - 2; dx++) b.sym(dx, y - 2, upper, skin, 'mouth'); // cupid's bow
      for (let dx = 0; dx < mw - 2; dx++) b.sym(dx, y + 2, lower, skin, 'mouth');
      bottom = y + 2;
    }
    b.set(CX - 2, y + 1, lip[4], skin, 'mouth'); // shine
  }
  for (let dx = 0; dx < 2; dx++) b.sym(dx, bottom + 1, skin[2], skin, 'mouth'); // shadow under the lip
  G.lipBottom = bottom;

  const m = PEOPLE.metal[a.metal];
  if (a.lipPiercing === 'ring') {
    b.set(CX + mw - 2, bottom, m[3], skin, 'mouth');
    b.set(CX + mw - 2, bottom + 1, m[2], skin, 'mouth');
  }
  if (a.lipPiercing === 'labret') b.set(CX - 1, bottom + 2, m[4], skin, 'mouth');
  if (a.lipPiercing === 'snakeBites') {
    b.set(CX - mw + 1, bottom + 1, m[4], skin, 'mouth');
    b.set(CX + mw - 2, bottom + 1, m[4], skin, 'mouth');
  }
}

const FRECKLES = [
  [-2, 45], [1, 46], [-5, 46], [4, 45], [-8, 47], [7, 47], [-10, 46], [10, 46],
  [-6, 48], [6, 49], [-3, 47], [3, 48], [-12, 48], [12, 48], [0, 44], [-9, 49],
];

export function drawCheeksAndMarks(b, a, G, skin) {
  const cheekY = G.eyeY + 5;
  const cx0 = G.eyeIn + G.eyeW - 3;
  if (a.blush !== 'none') {
    const c = a.blush === 'rosy' ? PEOPLE.blush[2] : PEOPLE.blush[3];
    for (let dx = cx0; dx <= cx0 + 3; dx++) b.sym(dx, cheekY, c, skin, 'face');
    if (a.blush === 'rosy') for (let dx = cx0 + 1; dx <= cx0 + 2; dx++) b.sym(dx, cheekY + 1, c, skin, 'face');
  }
  if (a.freckles !== 'none') {
    const list = a.freckles === 'many' ? FRECKLES : FRECKLES.slice(0, 8);
    for (const [dx, y] of list) b.set(CX + dx, y, skin[1], skin, 'face');
  }
  if (a.wrinkles !== 'none') {
    for (let dx = 2; dx <= 7; dx++) b.sym(dx, 27, skin[2], skin, 'face');
    if (a.wrinkles === 'deep') {
      for (let dx = 3; dx <= 6; dx++) b.sym(dx, 30, skin[2], skin, 'face');
      const ox = G.eyeIn + G.eyeW + 1;
      b.sym(ox, G.eyeY - 1, skin[2], skin, 'face');
      b.sym(ox, G.eyeY + 1, skin[2], skin, 'face');
      b.sym(G.eyeIn + 4, G.mouthY - 2, skin[2], skin, 'face'); // smile lines
    }
  }
  if (a.chinCleft === 'cleft') {
    b.set(CX, G.chinBottom - 3, skin[2], skin, 'face');
    b.set(CX, G.chinBottom - 2, skin[2], skin, 'face');
  }
  // Scars: a pale line with a darker edge.
  const scar = (pts) => {
    for (const [x, y] of pts) b.set(x, y, skin[4], skin, 'face');
  };
  if (a.scar === 'eyebrow') {
    const x = CX + G.eyeIn + 2;
    scar([[x, G.browY - 1], [x + 1, G.browY], [x + 2, G.browY + 1]]);
  }
  if (a.scar === 'cheek') scar([[CX - 11, 45], [CX - 10, 46], [CX - 9, 47], [CX - 8, 48], [CX - 7, 49]]);
  if (a.scar === 'lip') scar([[CX + 2, G.mouthY - 3], [CX + 2, G.mouthY - 2], [CX + 2, G.mouthY + 1]]);
  if (a.scar === 'nose') scar([[CX - 2, G.eyeY + 3], [CX - 1, G.eyeY + 3], [CX, G.eyeY + 3], [CX + 1, G.eyeY + 3]]);
  if (a.mole === 'cheek') b.set(CX + 9, G.eyeY + 8, skin[0], skin, 'face');
  if (a.mole === 'lip') b.set(CX - 4 - G.n('mouthWidth') - 1, G.mouthY - 2, skin[0], skin, 'face');
  if (a.mole === 'chin') b.set(CX + 2, G.chinBottom - 3, skin[0], skin, 'face');
}

export function drawGlasses(b, a, G, skin) {
  if (a.glasses === 'none') return;
  const frame = a.glasses === 'round' ? PEOPLE.metal.gold : PEOPLE.metal.black;
  const y = G.eyeY;
  const x0 = G.eyeIn - 1;
  const x1 = G.eyeIn + G.eyeW;
  const top = y - 3;
  const bot = y + 2;
  for (const side of [-1, 1]) {
    const px = (dx, yy, c) => b.set(sx(side, dx), yy, c, frame, 'glasses');
    if (a.glasses === 'sunglasses') {
      for (let yy = top + 1; yy < bot; yy++) for (let dx = x0 + 1; dx < x1; dx++) px(dx, yy, frame[2]);
      px(side < 0 ? x1 - 2 : x0 + 2, top + 1, frame[4]);
    }
    const round = a.glasses === 'round';
    for (let dx = x0 + (round ? 1 : 0); dx <= x1 - (round ? 1 : 0); dx++) {
      px(dx, top, frame[1]);
      px(dx, bot, frame[1]);
    }
    for (let yy = top + 1; yy < bot; yy++) {
      px(x0, yy, frame[1]);
      px(x1, yy, frame[1]);
    }
    for (let dx = x1 + 1; dx < G.hw(top + 1); dx++) px(dx, top + 1, frame[1]); // arm
  }
  for (let dx = 0; dx < x0; dx++) b.sym(dx, top + 1, frame[1], frame, 'glasses'); // bridge
}

// Upper-ear piercings are drawn with the ears; lobe earrings after the hair (visible).
export function drawEarPiercings(b, a, G) {
  if (a.earPiercings === 'none' || !G.ear) return;
  const m = PEOPLE.metal[a.metal];
  const e = G.ear;
  const rim = e.base + e.w - 1;
  const pts = {
    helix: [[rim, e.top + 1], [rim, e.top + 3]],
    industrial: [[e.base, e.top], [e.base + 1, e.top], [rim - 1, e.top + 1], [rim, e.top + 1]],
    several: [[rim, e.top + 1], [rim, e.top + 4], [rim, e.bottom - 3]],
  }[a.earPiercings];
  for (const [dx, y] of pts) b.sym(dx, y, m[3], m, 'ear');
}

export function drawEarrings(b, a, G) {
  if (a.earrings === 'none' || !G.ear) return;
  const m = PEOPLE.metal[a.metal];
  const x = G.ear.lobe;
  const y = G.ear.bottom;
  const put = (dx, yy, c) => b.sym(dx, yy, c, m, 'earring');
  if (a.earrings === 'studs') {
    put(x, y, m[4]);
  } else if (a.earrings === 'smallHoops') {
    put(x, y + 1, m[3]);
    put(x - 1, y + 2, m[2]);
    put(x + 1, y + 2, m[3]);
    put(x, y + 3, m[2]);
  } else if (a.earrings === 'bigHoops') {
    put(x, y + 1, m[3]);
    for (let k = 2; k <= 4; k++) {
      put(x - 1, y + k, m[2]);
      put(x + 1, y + k, m[3]);
    }
    put(x, y + 5, m[2]);
  } else if (a.earrings === 'dangles') {
    put(x, y + 1, m[3]);
    put(x, y + 2, m[3]);
    put(x, y + 3, PEOPLE.iris.blue[3]);
    put(x, y + 4, PEOPLE.iris.blue[2]);
  }
}
