// Character portrait (3:4, 72x96 pixels), drawn from the appearance chosen in the
// character creator. Layers, back to front: back hair, neck, top, ears, head, skin marks,
// eyes, brows, nose, mouth, facial hair, glasses, front hair, earrings; then a 1px
// outline and the backdrop.

import { PEOPLE, RAMPS } from '../palette.js';
import { createBuffer } from './buffer.js';
import { geometry, drawHead, drawEars, drawNeck, drawTop } from './face.js';
import { drawEyes, drawBrows, drawNose, drawMouth, drawCheeksAndMarks, drawGlasses, drawEarPiercings, drawEarrings } from './features.js';
import { drawBackHair, drawFrontHair, drawFacialHair } from './hair.js';

export { PW as PORTRAIT_W, PH as PORTRAIT_H } from './buffer.js';

export function renderPortrait(a) {
  const b = createBuffer();
  const G = geometry(a);
  const skin = PEOPLE.skin[a.skin];
  const hair = PEOPLE.hair[a.hairColor];

  drawBackHair(b, a, G, hair);
  drawNeck(b, G, skin);
  drawTop(b, a, G, PEOPLE.cloth[a.topColor], skin, RAMPS.white);
  drawEars(b, G, skin);
  drawEarPiercings(b, a, G);
  drawHead(b, G, skin);
  drawCheeksAndMarks(b, a, G, skin);
  drawEyes(b, a, G, skin, PEOPLE.iris[a.eyeColor]);
  drawBrows(b, a, G, skin, hair);
  drawNose(b, a, G, skin);
  drawMouth(b, a, G, skin);
  drawFacialHair(b, a, G, hair);
  drawGlasses(b, a, G, skin);
  drawFrontHair(b, a, G, hair, skin);
  drawEarrings(b, a, G);
  b.finish(PEOPLE.backdrop);
  return b.toCanvas();
}
