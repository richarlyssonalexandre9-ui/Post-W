// Portrait: hair styles (back layer, front layer) and facial hair.

import { CX, PW, PH } from './buffer.js';
import { hash2 } from '../pixels.js';

const SKULL_CY = 35; // skull ellipse center (y) and radius
const SKULL_RY = 22;

// Per style: cap volume (px above the skull), hairline shape, texture, how far the side
// hair falls (`sides`), and extras (crest, bun, tail, back hair).
const STYLES = {
  bald: null,
  buzz: { v: 0, line: 'natural', texture: 'stubble', sideburns: true },
  short: { v: 2, line: 'fringe', texture: 'straight', sideburns: true },
  sidePart: { v: 2, line: 'swept', texture: 'straight', sideburns: true, part: 5 },
  slicked: { v: 2, line: 'high', texture: 'back', sideburns: true },
  curly: { v: 4, line: 'curls', texture: 'curly', bumpy: 1.5, sides: { bottom: 47, out: 3, inset: 1 } },
  afro: { v: 9, line: 'natural', texture: 'curly', bumpy: 1.2, sides: { bottom: 50, out: 7, inset: 0 } },
  mohawk: { v: 0, line: 'natural', texture: 'stubble', crest: { hw: 5, v: 7 } },
  bob: { v: 2, line: 'bangs', texture: 'straight', sides: { bottom: 61, out: 4, inset: 2 } },
  long: { v: 2, line: 'curtain', texture: 'straight', sides: { bottom: 88, out: 4, inset: 2 }, back: 86 },
  ponytail: { v: 1, line: 'natural', texture: 'back', tail: true },
  bun: { v: 1, line: 'natural', texture: 'back', bun: true },
};

function makeShape(a, G) {
  const style = STYLES[a.hairStyle];
  const rx = 16.5 + G.n('foreheadWidth');
  const sOf = (x) => x + 0.5 - CX; // signed distance from the axis
  const norm = (x, y, v) => {
    const s = sOf(x) / (rx + v);
    const t = (y + 0.5 - SKULL_CY) / (SKULL_RY + v);
    return Math.sqrt(s * s + t * t);
  };
  const inCap = (x, y, v, bumpy = 0) => {
    let r = 1;
    if (bumpy) {
      const ang = Math.atan2(y + 0.5 - SKULL_CY, sOf(x));
      r += (bumpy * Math.sin(ang * 9)) / (rx + v);
    }
    return norm(x, y, v) <= r;
  };
  const base = G.hairline;
  const line = (s) => {
    const ad = Math.abs(s);
    switch (style.line) {
      case 'high': return base - 1 + Math.max(0, ad - 10) * 0.6;
      case 'fringe': return base + 2 - ((Math.floor(ad) + 1) % 3 === 0 ? 1 : 0) + Math.max(0, ad - 11) * 0.6;
      case 'swept': return ad > 10 ? base + (ad - 9) * 0.7 : Math.min(G.browY - 2, base + 1 + Math.max(0, 4 - s) * 0.45);
      case 'bangs': return ad < G.hw(G.browY) - 2 ? G.browY - 2 + (Math.floor(ad) % 4 === 0 ? 1 : 0) : 60;
      case 'curtain': return base - 1 + Math.min(ad, 9) * 0.9;
      case 'curls': return base + 1 + (Math.floor(ad) % 4 < 2 ? 1 : 0) + Math.max(0, ad - 10) * 0.6;
      default: return base + Math.max(0, ad - 9) * 0.7;
    }
  };
  return { style, rx, sOf, norm, inCap, line };
}

// Is (x, y) covered by the front hair of this style?
function frontHair(x, y, a, G, sh) {
  const { style, sOf, inCap, line } = sh;
  const s = sOf(x);
  const ad = Math.abs(s);
  const fhw = G.hw(y);
  const insideFace = ad < fhw;

  // The cap: above the hairline over the face, and the temples outside it.
  if (inCap(x, y, style.v, style.bumpy)) {
    if (insideFace ? y <= line(s) : y <= G.eyeY - 4) return true;
  }
  if (style.sideburns && ad >= fhw - (G.female ? 1 : 2) && ad < fhw && y > line(s) && y <= G.eyeY + 1) return true;
  if (style.crest && ad < style.crest.hw) {
    // Spiky crest: alternating spike heights, a bit narrower at the top.
    const v = style.crest.v + (Math.floor(ad) % 2 ? -2 : 1) - (ad > 3 ? 2 : 0);
    if (inCap(x, y, v) && y <= line(s) + 1) return true;
  }
  if (style.bun) {
    const dy = y + 0.5 - 10;
    if (s * s + dy * dy <= 36) return true;
  }
  if (style.sides) {
    const { bottom, out, inset } = style.sides;
    const jag = Math.floor(hash2(x, 7) * 3) - 1;
    if (y >= 26 && y <= bottom + jag) {
      const inner = y <= G.chinBottom ? fhw - inset : G.neckHW + 1;
      const outer = (y < SKULL_CY ? Math.max(fhw, 15) : 16 + G.n('foreheadWidth')) + out - (y > bottom - 6 ? 1 : 0);
      if (ad >= inner && ad < outer) return true;
    }
  }
  return false;
}

function backHair(x, y, a, G, sh) {
  const { style, sOf } = sh;
  const s = sOf(x);
  if (style.back && y >= 30 && y <= style.back && Math.abs(s) < 16 + G.n('foreheadWidth') + 3) return true;
  if (style.tail && y >= 32 && y <= 74) {
    const w = 5 - (y - 32) / 12;
    if (s >= 14 && s < 14 + w) return true;
  }
  return false;
}

function shadeAt(x, y, a, sh, back) {
  const { style, sOf, norm, rx } = sh;
  const s = sOf(x);
  let shade = back ? 1 : 2;
  const nd = norm(x, y, style.v);
  if (!back) {
    if (s < 0 && y < SKULL_CY - 4 && nd > 0.7 && nd < 0.92) shade = 3; // rim light, upper left
    if (s < -3 && y < SKULL_CY - 9 && nd > 0.78 && nd < 0.88) shade = 4;
    if (s > rx - 2) shade = 1; // shadow side
  }
  if (style.texture === 'straight' && (x + Math.floor(y / 4)) % 5 === 0) shade -= 1;
  if (style.texture === 'curly') {
    const h = hash2(x * 3, y * 5);
    if (h > 0.72) shade -= 1;
    else if (h < 0.12) shade += 1;
  }
  if (style.texture === 'back' && (y + Math.floor(Math.abs(s) / 3)) % 3 === 0) shade -= 1;
  if (style.part && Math.abs(s - style.part) < 1 && y < 24) shade = 1;
  return Math.max(1, Math.min(4, shade));
}

export function drawBackHair(b, a, G, hair) {
  if (!STYLES[a.hairStyle]) return;
  const sh = makeShape(a, G);
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      if (backHair(x, y, a, G, sh)) b.set(x, y, hair[shadeAt(x, y, a, sh, true)], hair, 'hairBack');
    }
  }
  if (sh.style.tail) for (let k = 0; k < 2; k++) b.set(CX + 14 + k, 36, hair[0], hair, 'hairBack'); // hair tie
}

export function drawFrontHair(b, a, G, hair, skin) {
  const sh = makeShape(a, G);
  if (!sh.style) {
    // Bald: a little shine on the scalp.
    for (const [dx, y] of [[6, 16], [5, 17], [7, 17], [6, 18]]) b.set(CX - 1 - dx, y, skin[4], skin, 'face');
    return;
  }
  const mask = [];
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      if (!frontHair(x, y, a, G, sh)) continue;
      if (sh.style.texture === 'stubble' && !(sh.style.crest && Math.abs(sh.sOf(x)) < sh.style.crest.hw)) {
        // Shaved: dotted hair over the skin.
        if ((x + y) % 2 === 0 && b.get(x, y)) b.set(x, y, hair[1], skin, b.tagAt(x, y));
        continue;
      }
      b.set(x, y, hair[shadeAt(x, y, a, sh, false)], hair, 'hair');
      mask.push([x, y]);
    }
  }
  // Darker inner edge where the hair meets the face.
  for (const [x, y] of mask) {
    for (const [nx, ny] of [[x, y + 1], [x - 1, y], [x + 1, y], [x, y - 1]]) {
      const t = b.tagAt(nx, ny);
      if (t && t !== 'hair' && t !== 'hairBack') {
        b.set(x, y, hair[1], hair, 'hair');
        break;
      }
    }
  }
}

export function drawFacialHair(b, a, G, hair) {
  if (a.facialHair === 'none') return;
  const mw = 4 + G.n('mouthWidth');
  const lipTop = G.mouthY - (a.lips === 'full' ? 2 : 1);
  const lipBottom = G.lipBottom ?? G.mouthY + 1;
  const onLips = (ad, y) => ad < mw && y >= G.mouthY - 1 && y <= lipBottom;
  const put = (x, y, shade) => b.set(x, y, hair[shade], hair, 'beard');

  for (let y = G.eyeY + 4; y <= G.chinBottom + 2; y++) {
    const fhw = y <= G.chinBottom ? G.hw(y) : G.hw(G.chinBottom) + 1;
    for (let x = CX - fhw; x < CX + fhw; x++) {
      const ad = Math.abs(x + 0.5 - CX);
      let on = false;
      switch (a.facialHair) {
        case 'stubble': {
          // Sparse dots on the upper lip, around the mouth and along the jaw.
          const zone = (y >= lipTop - 2 && y <= G.chinBottom) || (y >= G.noseTip + 2 && ad > fhw - 4);
          if (zone && !onLips(ad, y) && hash2(x * 7, y * 13) < 0.3) put(x, y, 1);
          continue;
        }
        case 'mustache':
          on = y >= lipTop - 2 && y < lipTop && ad < mw + 1;
          break;
        case 'goatee': {
          const chinW = 4 - Math.max(0, y - lipBottom - 3) * 0.5; // tapers toward the tip
          on = (y >= lipTop - 2 && y < lipTop && ad < mw + 1) || (y > lipBottom + 1 && y <= G.chinBottom + 1 && ad < chinW) || (y >= lipTop && y <= lipBottom + 1 && ad >= mw && ad < mw + 1);
          break;
        }
        case 'beard':
          on = !onLips(ad, y) && ((y >= G.noseTip - 2 && ad > G.hw(Math.min(y, G.chinBottom)) - 4) || y >= lipTop - 2);
          break;
      }
      if (on) put(x, y, y > G.chinBottom - 2 || ad > fhw - 2 ? 1 : (x + y) % 4 === 0 ? 1 : 2);
    }
  }
}
