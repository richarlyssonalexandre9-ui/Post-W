// Furniture models, built from boxes (see raster.js). Authored with the front facing +y,
// relative to the footprint corner. Texture callbacks get authoring-frame faces:
// 'left' is the front (+y) face, 'right' is the +x side face, 'back' is the -y face
// (only visible when the object is turned with front '-y' or '-x').

import { rasterize, translate, swapXY } from './raster.js';
import { ROOM_MODELS } from './models/rooms.js';
import { KITCHEN_BATH_MODELS } from './models/kitchen-bath.js';
import { STAIR_MODELS } from './models/stairs.js';

const MODELS = { ...ROOM_MODELS, ...KITCHEN_BATH_MODELS, ...STAIR_MODELS };

// Mirror along y inside a footprint of the given depth: the front ends up facing -y.
function flipY(b, depth) {
  const tex = b.tex
    ? (face, lx, ly, lz, bb) => b.tex(face === 'left' ? 'back' : face, lx, face === 'left' ? ly : b.y1 - b.y0 - ly, lz, bb)
    : null;
  return { ...b, y0: depth - b.y1, y1: depth - b.y0, tex };
}

// front: 'y' (default), 'x', '-y' or '-x' — the direction the object's front faces.
function orient(boxes, front, depth) {
  switch (front) {
    case 'x': return boxes.map(swapXY);
    case '-y': return boxes.map((b) => flipY(b, depth));
    case '-x': return boxes.map((b) => swapXY(flipY(b, depth)));
    default: return boxes;
  }
}

// Builds the sprite of one placed object, rasterized at its exact world position.
export function buildObjectSprite(obj) {
  const model = MODELS[obj.model];
  if (!model) throw new Error('Unknown model: ' + obj.model);
  let boxes = orient(model(), obj.front, obj.size[1]);
  boxes = translate(boxes, obj.x0, obj.y0);
  obj.z1 = Math.max(...boxes.map((b) => b.z1));
  return rasterize(boxes);
}
