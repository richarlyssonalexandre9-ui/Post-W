// Furniture models, built from primitives (see geom.js / raster.js). Authored with the
// front facing +y, relative to the footprint corner. Box texture callbacks get
// authoring-frame faces: 'left' is the front (+y) face, 'right' is the +x side face,
// 'back' is the -y face (only visible when the object is turned with front '-y' or '-x').

import { rasterize } from './raster.js';
import { translate, swapXY, flipY } from './geom.js';
import { ROOM_MODELS } from './models/rooms.js';
import { KITCHEN_BATH_MODELS } from './models/kitchen-bath.js';
import { STAIR_MODELS } from './models/stairs.js';

const MODELS = { ...ROOM_MODELS, ...KITCHEN_BATH_MODELS, ...STAIR_MODELS };

// front: 'y' (default), 'x', '-y' or '-x' — the direction the object's front faces.
function orient(prims, front, depth) {
  switch (front) {
    case 'x': return prims.map(swapXY);
    case '-y': return prims.map((p) => flipY(p, depth));
    case '-x': return prims.map((p) => swapXY(flipY(p, depth)));
    default: return prims;
  }
}

// The primitives of a placed object, in world space (cached on the object).
export function objectPrims(obj) {
  if (!obj.prims) {
    const model = MODELS[obj.model];
    if (!model) throw new Error('Unknown model: ' + obj.model);
    obj.prims = translate(orient(model(), obj.front, obj.size[1]), obj.x0, obj.y0);
  }
  return obj.prims;
}

// Builds the sprite of one placed object, rasterized at its exact world position.
export function buildObjectSprite(obj) {
  const prims = objectPrims(obj);
  obj.z1 = Math.max(...prims.map(topOf));
  return rasterize(prims);
}

function topOf(p) {
  switch (p.kind) {
    case 'box': return p.z1;
    case 'ell': return p.cz + p.rz;
    case 'cyl': return p.z1;
    default: return Math.max(p.az, p.bz) + p.r * 16;
  }
}
