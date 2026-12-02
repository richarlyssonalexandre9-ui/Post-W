// Portrait: face geometry, head, ears, neck and clothes.

import { CX, PH, curve } from './buffer.js';
import { numeric } from '../../data/appearance.js';

const smooth = (t) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

// All the measurements the other layers need, from the appearance.
export function geometry(a) {
  const female = a.sex === 'female';
  const n = (key) => numeric(a, key);
  const chinBottom = 66 + n('chinLength') - (female ? 1 : 0);
  const jaw = 14 + n('jawWidth') - (female ? 1 : 0);
  const chin = 5 + n('chinWidth') - (female ? 1 : 0);
  const fw = n('foreheadWidth');
  const pts = [
    [13, 7], [15, 11], [18, 13.5 + fw * 0.5], [22, 15 + fw], [28, 16 + fw], [36, 16 + fw * 0.5],
    [43, 16 + n('cheekbones') * 0.8], [49, 15.4 + n('cheekFullness')], [56, jaw],
  ];
  if (a.jawShape === 'square') pts.push([chinBottom - 3, jaw - 1], [chinBottom - 1, chin + 2], [chinBottom, chin]);
  else if (a.jawShape === 'pointed') pts.push([chinBottom - 4, (jaw + chin) / 2 - 1], [chinBottom, chin - 1]);
  else pts.push([chinBottom - 4, (jaw + chin) / 2 + 1.5], [chinBottom - 1, chin + 1], [chinBottom, chin]);

  const hw = (y) => (y < 13 || y > chinBottom ? 0 : Math.round(curve(pts, y)));
  const noseTip = 50 + n('noseLength');
  return {
    female,
    n,
    hw,
    chinBottom,
    eyeY: 41,
    eyeIn: 4 + n('eyeSpacing'), // inner corner, distance from the axis
    eyeW: 6 + n('eyeSize'),
    browY: 37 - n('browHeight'),
    noseTip,
    mouthY: Math.round((noseTip + chinBottom) / 2) - 1,
    hairline: 24 - 2 * n('foreheadHeight'),
    neckHW: (female ? 5 : 6) + (n('build') > 0 ? 1 : 0),
    shoulderHW: (female ? 26 : 30) + 3 * n('build'),
    ear: null, // filled by drawEars
  };
}

export function drawHead(b, G, skin) {
  for (let y = 13; y <= G.chinBottom; y++) {
    const w = G.hw(y);
    for (let dx = 0; dx < w; dx++) {
      let left = skin[3];
      let right = skin[3];
      if (dx >= w - 3 + (y > 50 ? -1 : 0)) right = skin[2]; // shadow side
      if (dx === w - 1 && y > 54) left = skin[2]; // rounded jaw line
      if (y >= G.chinBottom - 1) {
        left = skin[2];
        right = skin[2];
      }
      b.set(CX - 1 - dx, y, left, skin, 'face');
      b.set(CX + dx, y, right, skin, 'face');
    }
  }
  // Soft highlights on the lit side: forehead and cheekbone.
  for (let y = 21; y <= 24; y++) for (let dx = 5; dx <= 8; dx++) b.set(CX - 1 - dx, y, skin[4], skin, 'face');
  if (G.n('cheekbones') > 0) {
    for (let dx = G.eyeIn + 2; dx <= G.eyeIn + G.eyeW; dx++) b.set(CX - 1 - dx, G.eyeY + 4, skin[4], skin, 'face');
  }
  if (G.n('cheekbones') < 0 || G.n('cheekFullness') < 0) {
    // Hollow cheeks: a soft shadow under the cheekbone.
    for (let dx = G.eyeIn + 3; dx <= G.eyeIn + G.eyeW + 1; dx++) b.sym(dx, G.eyeY + 8, skin[2], skin, 'face');
  }
}

// Ears sit just outside the face; the head is drawn over their inner edge.
export function drawEars(b, G, skin) {
  const s = G.n('earSize');
  const top = G.eyeY - 3 - (s > 0 ? 1 : 0);
  const bottom = G.noseTip + 1 + s;
  const base = G.hw(G.eyeY + 2);
  const ew = 3 + s;
  for (let y = top; y <= bottom; y++) {
    const edge = y === top || y >= bottom - 1;
    const w = edge ? ew - 1 : ew;
    for (let k = -1; k < w; k++) {
      const dx = base + k;
      const fold = k === w - 2 && !edge && y > top + 1;
      b.set(CX - 1 - dx, y, fold ? skin[2] : skin[3], skin, 'ear');
      b.set(CX + dx, y, fold ? skin[1] : skin[2], skin, 'ear');
    }
  }
  const mid = Math.round((top + bottom) / 2);
  b.sym(base, mid, skin[1], skin, 'ear');
  G.ear = { top, bottom, base, w: ew, lobe: base + Math.floor((ew - 1) / 2) };
}

export function drawNeck(b, G, skin) {
  const w = G.neckHW;
  for (let y = G.chinBottom - 6; y <= 86; y++) {
    for (let dx = 0; dx < w; dx++) {
      let left = skin[2];
      let right = dx >= w - 2 ? skin[1] : skin[2];
      if (y <= G.chinBottom + 2) {
        left = skin[1];
        right = skin[1];
      }
      b.set(CX - 1 - dx, y, left, skin, 'neck');
      b.set(CX + dx, y, right, skin, 'neck');
    }
  }
  if (!G.female) {
    b.set(CX - 1, G.chinBottom + 6, skin[3], skin, 'neck');
    b.set(CX - 1, G.chinBottom + 7, skin[1], skin, 'neck');
  }
}

// Shoulders and the top (t-shirt, v-neck, tank top, hoodie, jacket).
export function drawTop(b, a, G, cloth, skin, white) {
  const nw = G.neckHW;
  const sh = G.shoulderHW;
  for (let y = 76; y < PH; y++) {
    const w = Math.round(nw + 2 + (sh - nw - 2) * smooth((y - 76) / 12));
    for (let dx = 0; dx < w; dx++) {
      for (const side of [-1, 1]) {
        const x = side < 0 ? CX - 1 - dx : CX + dx;
        let c;
        let ramp = cloth;
        let shade = side > 0 && dx > w - 4 ? 1 : 2;
        if (side < 0 && dx > w - 9 && dx < w - 4 && y < 85) shade = 3; // lit shoulder
        if (dx === nw + 6 && y > 88) shade = Math.min(shade, 1); // fold

        switch (a.top) {
          case 'vneck':
            if (dx < nw && (y <= 79 || (y < 88 && dx < nw - (y - 79) * 0.8))) c = 'skin';
            else if (dx < nw + 1 && (y <= 80 || (y < 89 && dx < nw + 1 - (y - 79) * 0.8))) shade = 1;
            break;
          case 'tank':
            if (y < 84) {
              if (dx <= nw && y <= 83) c = 'skin';
              else if (dx > nw + 3) c = 'skin';
            } else if (dx >= nw + 6) c = 'skin';
            break;
          case 'hoodie':
            if (dx < nw - 1 && y <= 78) c = 'skin';
            else if (y >= 75 && y <= 81 && dx >= nw - 1 && dx <= nw + 5) shade = dx === nw - 1 ? 1 : 3; // hood
            else if (dx === 2 && y >= 81 && y <= 89) { ramp = white; shade = 3; } // drawstrings
            break;
          case 'jacket':
            if (dx < nw && y <= 79) c = 'skin';
            else if (dx < 3 + (y - 79) * 0.35 && y > 79) { ramp = white; shade = 3; } // shirt
            else if (dx < 4 + (y - 79) * 0.35 && y > 79) shade = 1; // lapel edge
            else if (y >= 76 && y <= 80 && dx >= nw && dx <= nw + 4) shade = 3; // collar
            break;
          default: // t-shirt
            if (dx < nw && y <= 79 - (dx >= nw - 1 ? 1 : 0)) c = 'skin';
            else if (y <= 81 && dx < nw + 1) shade = 1; // collar
        }
        if (c === 'skin') {
          const s = y < 80 ? 2 : side > 0 && dx > w - 4 ? 1 : 3;
          b.set(x, y, skin[s], skin, 'body');
        } else {
          b.set(x, y, ramp[shade], cloth, 'body');
        }
      }
    }
  }
}
