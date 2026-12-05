// In-game person: hair (12 styles), facial hair, glasses and earrings, as boxes placed
// around the head from body.js. z0 = bottom of the head, yo = head forward offset (lean).
// Face rows (1 px each, from the chin): 2 mouth, 3 nose, 4 eyes, 5 glasses rim, 6 brows;
// the fringe starts at row 7. Sizes follow HEAD.

import { box as B } from '../raster.js';
import { hash2 } from '../pixels.js';
import { HEAD } from './body.js';
import { PEOPLE } from '../palette.js';

const noise = (lx, ly, lz) => {
  const h = hash2(Math.floor(lx * 60) + Math.floor(lz) * 31, Math.floor(ly * 60));
  return h > 0.72 ? 1 : h < 0.18 ? -1 : null;
};
const strands = (f, lx, ly, lz) => (f === 'top' ? (Math.floor(lx * 70) % 3 === 0 ? -1 : null) : Math.floor((lx + ly) * 70) % 4 === 0 ? -1 : null);
const combed = (f, lx, ly) => (f === 'top' && Math.floor(lx * 60) % 2 === 0 ? -1 : null);

function stubbleTex(C) {
  return (f, lx, ly, lz) => (hash2(Math.floor(lx * 60) + Math.floor(lz) * 17, Math.floor(ly * 60)) > 0.45 ? [C.hair, -1] : null);
}

function hairBoxes(a, C, z0, yo) {
  const H = C.hair;
  const x = HEAD.hx;
  const y0 = HEAD.y0 + yo;
  const y1 = HEAD.y1 + yo;
  const top = z0 + HEAD.h;
  const out = [];
  // Cap over the top, back and sides; its front edge stops before the forehead.
  const cap = (pad, bottom, frontTo, tex) => out.push(B(-x - pad, y0 - pad, z0 + bottom, x + pad, frontTo, top + pad * 10, H, tex));
  // Fringe over the forehead (row 7 and up: the brows are on row 6).
  const fringe = (xa, xb, bottom, pad, tex) => out.push(B(xa, y1 - 0.05, z0 + bottom, xb, y1 + pad, top + pad * 10, H, tex));
  const sideburns = () => {
    out.push(B(-x - 0.01, 0.02 + yo, z0 + 4, -x + 0.008, y1 - 0.05, z0 + 7, H));
    out.push(B(x - 0.008, 0.02 + yo, z0 + 4, x + 0.01, y1 - 0.05, z0 + 7, H));
  };
  const shaved = () => {
    // Stubble shell over the top, sides and back of the head.
    const st = stubbleTex(C);
    out.push(B(-x - 0.004, y0 - 0.004, z0 + 7.5, x + 0.004, y1 + 0.004, top + 0.3, C.skin, st));
    out.push(B(-x - 0.004, y0 - 0.004, z0 + 3, x + 0.004, y0 + 0.08, z0 + 7.5, C.skin, st));
    out.push(B(-x - 0.004, y0 + 0.08, z0 + 5, -x + 0.002, 0.05 + yo, z0 + 7.5, C.skin, st));
    out.push(B(x - 0.002, y0 + 0.08, z0 + 5, x + 0.004, 0.05 + yo, z0 + 7.5, C.skin, st));
  };
  const backLow = (pad, bottom) => out.push(B(-x - pad, y0 - pad, z0 + bottom, x + pad, y0 + 0.07, z0 + 5, H));

  switch (a.hairStyle) {
    case 'buzz':
      shaved();
      break;
    case 'short':
      cap(0.015, 5, y1 - 0.05, strands);
      backLow(0.012, 3.5);
      fringe(-x - 0.012, x + 0.012, 7, 0.015, strands);
      sideburns();
      break;
    case 'sidePart':
      cap(0.015, 5, y1 - 0.05, strands);
      backLow(0.012, 3.5);
      fringe(-x - 0.014, 0.035, 6.5, 0.018, strands);
      fringe(0.035, x + 0.012, 7.4, 0.012, strands);
      sideburns();
      break;
    case 'slicked':
      cap(0.012, 4.5, y1 - 0.03, combed);
      backLow(0.01, 3);
      fringe(-x - 0.01, x + 0.01, 7.6, 0.01, combed);
      sideburns();
      break;
    case 'curly':
      cap(0.035, 4.5, y1 - 0.04, noise);
      fringe(-x - 0.035, x + 0.035, 6.8, 0.03, noise);
      break;
    case 'afro':
      out.push(B(-x - 0.055, y0 - 0.07, z0 + 3, x + 0.055, y1 - 0.07, top + 3.5, H, noise));
      out.push(B(-x - 0.04, y1 - 0.08, z0 + 7, x + 0.04, y1 + 0.03, top + 3, H, noise));
      break;
    case 'mohawk':
      shaved();
      out.push(B(-0.035, y0 - 0.012, z0 + 8, 0.035, y1 + 0.012, top + 3.5, H, strands));
      out.push(B(-0.022, y0 + 0.04, top + 3.5, 0.022, y1 - 0.05, top + 5, H));
      break;
    case 'bob':
      out.push(B(-x - 0.025, y0 - 0.03, z0 + 0.5, x + 0.025, y1 - 0.07, top + 0.3, H, strands));
      fringe(-x - 0.016, x + 0.016, 6.4, 0.016, strands);
      out.push(B(-x - 0.025, y1 - 0.07, z0 + 0.5, -x + 0.005, y1 + 0.016, z0 + 6.4, H, strands));
      out.push(B(x - 0.005, y1 - 0.07, z0 + 0.5, x + 0.025, y1 + 0.016, z0 + 6.4, H, strands));
      break;
    case 'long':
      cap(0.016, 4, y1 - 0.06, strands);
      fringe(-x - 0.014, x + 0.014, 7, 0.016, strands);
      out.push(B(-x - 0.025, y0 - 0.04, z0 - 7, x + 0.025, y0 + 0.05, z0 + 7, H, strands)); // back
      out.push(B(-x - 0.025, y0 + 0.05, z0 - 4, -x + 0.005, y1 + 0.012, z0 + 7, H, strands)); // sides
      out.push(B(x - 0.005, y0 + 0.05, z0 - 4, x + 0.025, y1 + 0.012, z0 + 7, H, strands));
      break;
    case 'ponytail':
      cap(0.012, 4.5, y1 - 0.03, combed);
      fringe(-x - 0.01, x + 0.01, 7.4, 0.01, combed);
      out.push(B(-0.04, y0 - 0.085, z0 - 4, 0.04, y0 - 0.01, z0 + 6.5, H, strands));
      out.push(B(-0.045, y0 - 0.04, z0 + 5.5, 0.045, y0 - 0.005, z0 + 6.7, C.metal));
      break;
    case 'bun':
      cap(0.012, 4.5, y1 - 0.03, combed);
      fringe(-x - 0.01, x + 0.01, 7.4, 0.01, combed);
      out.push(B(-0.065, y0 - 0.04, top + 0.2, 0.065, y0 + 0.09, top + 3.8, H, noise));
      break;
    default: // bald
  }
  return out;
}

function facialHairBoxes(a, C, z0, yo) {
  const H = C.hair;
  const x = HEAD.hx;
  const y1 = HEAD.y1 + yo;
  const out = [];
  const lipCol = C.lip || C.skin;
  const mustache = () => out.push(B(-0.06, y1 - 0.012, z0 + 3, 0.06, y1 + 0.012, z0 + 3.95, H));
  if (a.facialHair === 'mustache') mustache();
  if (a.facialHair === 'goatee') {
    mustache();
    out.push(B(-0.05, y1 - 0.025, z0 - 0.6, 0.05, y1 + 0.01, z0 + 1.95, H));
  }
  if (a.facialHair === 'beard') {
    // The mouth stays visible through the beard.
    const mouth = (f, lx, ly, lz) => (f === 'py' && Math.floor(lz) === 2 && Math.abs(lx - x - 0.006) < 0.04 ? [lipCol, C.lip ? 0 : -1] : noise(lx, ly, lz));
    out.push(B(-x - 0.006, -0.04 + yo, z0 - 0.8, x + 0.006, y1 + 0.01, z0 + 3, H, mouth));
    mustache();
  }
  if (a.facialHair === 'stubble') {
    const st = stubbleTex(C);
    out.push(B(-x - 0.003, -0.03 + yo, z0 + 0.2, x + 0.003, y1 + 0.004, z0 + 1.95, C.skin, st));
    out.push(B(-0.05, y1 - 0.01, z0 + 3, 0.05, y1 + 0.005, z0 + 3.95, C.skin, st));
  }
  return out;
}

function glassesBoxes(a, C, z0, yo) {
  if (a.glasses === 'none') return [];
  const x = HEAD.hx;
  const y1 = HEAD.y1 + yo;
  const frame = a.glasses === 'round' ? PEOPLE.metal.gold : PEOPLE.metal.black;
  const rim = 0.112; // the eyes sit at +-0.062
  const out = [];
  if (a.glasses === 'sunglasses') {
    out.push(B(-rim, y1, z0 + 4, rim, y1 + 0.014, z0 + 6, frame, (f, lx, ly, lz) => (Math.floor(lz) === 5 && lx < 0.05 ? 2 : null)));
  } else {
    out.push(B(-rim, y1, z0 + 5, rim, y1 + 0.014, z0 + 6, frame)); // top rim and bridge
    for (const s of [-1, 1]) out.push(B(s * rim - 0.014, y1, z0 + 4, s * rim + 0.014, y1 + 0.014, z0 + 5, frame)); // outer rims
  }
  // Arms back to the ears.
  out.push(B(-x - 0.008, 0.02 + yo, z0 + 5, -x + 0.002, y1, z0 + 6, frame));
  out.push(B(x - 0.002, 0.02 + yo, z0 + 5, x + 0.008, y1, z0 + 6, frame));
  return out;
}

function earringBoxes(a, C, z0, yo) {
  if (a.earrings === 'none') return [];
  const out = [];
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -HEAD.hx - 0.022 : HEAD.hx + 0.006;
    const xb = xa + 0.016;
    if (a.earrings === 'studs') out.push(B(xa, 0.005 + yo, z0 + 3, xb, 0.025 + yo, z0 + 4, C.metal));
    if (a.earrings === 'smallHoops') out.push(B(xa, 0.005 + yo, z0 + 1.5, xb, 0.025 + yo, z0 + 3, C.metal));
    if (a.earrings === 'bigHoops') out.push(B(xa, -0.005 + yo, z0, xb, 0.035 + yo, z0 + 3, C.metal));
    if (a.earrings === 'dangles') {
      out.push(B(xa, 0.005 + yo, z0 + 1, xb, 0.022 + yo, z0 + 3, C.metal));
      out.push(B(xa - 0.003, 0.0 + yo, z0, xb + 0.003, 0.027 + yo, z0 + 1, PEOPLE.iris.blue));
    }
  }
  return out;
}

export function headExtras(a, C, z0, yo) {
  return [...hairBoxes(a, C, z0, yo), ...facialHairBoxes(a, C, z0, yo), ...glassesBoxes(a, C, z0, yo), ...earringBoxes(a, C, z0, yo)];
}
