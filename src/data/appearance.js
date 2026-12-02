// Character creator data: categories, fields and their options.
//
// The chosen appearance is a flat object { field: optionId, name: '...' }. It drives the
// portrait (src/art/portrait/) and, next, the in-game sprite. Fields with `scale: true` are
// read as numbers centered on the middle option (Small / Average / Large -> -1 / 0 / 1).
// Labels live in strings/en.js: creator.tab.<category>, creator.field.<field>,
// creator.opt.<optionId>.

export const FIELDS = {
  name: { type: 'text', max: 12 },
  sex: { options: ['male', 'female'] },
  skin: { options: ['porcelain', 'fair', 'light', 'olive', 'tan', 'brown', 'dark', 'deep'] },
  build: { options: ['slim', 'average', 'broad'], scale: true },

  hairStyle: { options: ['bald', 'buzz', 'short', 'sidePart', 'slicked', 'curly', 'afro', 'mohawk', 'bob', 'long', 'ponytail', 'bun'] },
  hairColor: { options: ['black', 'darkBrown', 'brown', 'lightBrown', 'blonde', 'platinum', 'ginger', 'auburn', 'gray', 'white', 'blue', 'red', 'green', 'pink', 'purple'] },
  facialHair: { options: ['none', 'stubble', 'mustache', 'goatee', 'beard'] },

  foreheadHeight: { options: ['low', 'average', 'high'], scale: true },
  foreheadWidth: { options: ['narrow', 'average', 'wide'], scale: true },
  wrinkles: { options: ['none', 'light', 'deep'] },

  eyeShape: { options: ['almond', 'round', 'hooded', 'upturned', 'downturned'] },
  eyeSize: { options: ['small', 'average', 'large'], scale: true },
  eyeSpacing: { options: ['close', 'average', 'wide'], scale: true },
  eyeColor: { options: ['brown', 'darkBrown', 'hazel', 'green', 'blue', 'gray', 'amber'] },
  darkCircles: { options: ['none', 'light', 'heavy'] },
  lashes: { options: ['short', 'long'] },

  browShape: { options: ['straight', 'softArch', 'highArch', 'angled'] },
  browThickness: { options: ['thin', 'medium', 'thick'] },
  browHeight: { options: ['low', 'average', 'high'], scale: true },
  browColor: { options: ['matchHair', 'black', 'darkBrown', 'lightBrown', 'blonde', 'gray'] },
  browPiercing: { options: ['none', 'bar'] },

  noseShape: { options: ['straight', 'button', 'roman', 'wide'] },
  noseWidth: { options: ['narrow', 'average', 'wide'], scale: true },
  noseLength: { options: ['short', 'average', 'long'], scale: true },
  nosePiercing: { options: ['none', 'stud', 'ring', 'septum'] },

  lips: { options: ['thin', 'medium', 'full'] },
  mouthWidth: { options: ['narrow', 'average', 'wide'], scale: true },
  lipColor: { options: ['natural', 'nude', 'pink', 'red', 'plum', 'dark'] },
  lipPiercing: { options: ['none', 'ring', 'labret', 'snakeBites'] },

  cheekFullness: { options: ['hollow', 'average', 'full'], scale: true },
  cheekbones: { options: ['low', 'average', 'high'], scale: true },
  blush: { options: ['none', 'light', 'rosy'] },
  freckles: { options: ['none', 'some', 'many'] },

  jawWidth: { options: ['narrow', 'slim', 'average', 'wide', 'broad'], scale: true },
  jawShape: { options: ['round', 'square', 'pointed'] },

  chinLength: { options: ['short', 'average', 'long'], scale: true },
  chinWidth: { options: ['narrow', 'average', 'wide'], scale: true },
  chinCleft: { options: ['none', 'cleft'] },

  earSize: { options: ['small', 'average', 'large'], scale: true },
  earrings: { options: ['none', 'studs', 'smallHoops', 'bigHoops', 'dangles'] },
  earPiercings: { options: ['none', 'helix', 'industrial', 'several'] },
  metal: { options: ['silver', 'gold', 'black'] },

  glasses: { options: ['none', 'round', 'square', 'sunglasses'] },
  scar: { options: ['none', 'eyebrow', 'cheek', 'lip', 'nose'] },
  mole: { options: ['none', 'cheek', 'lip', 'chin'] },

  top: { options: ['tshirt', 'vneck', 'tank', 'hoodie', 'jacket'] },
  topColor: { options: ['teal', 'navy', 'red', 'green', 'mustard', 'purple', 'brown', 'gray', 'black', 'white'] },
};

export const CATEGORIES = [
  { id: 'basics', fields: ['name', 'sex', 'skin', 'build'] },
  { id: 'hair', fields: ['hairStyle', 'hairColor', 'facialHair'] },
  { id: 'forehead', fields: ['foreheadHeight', 'foreheadWidth', 'wrinkles'] },
  { id: 'eyes', fields: ['eyeShape', 'eyeSize', 'eyeSpacing', 'eyeColor', 'darkCircles', 'lashes'] },
  { id: 'brows', fields: ['browShape', 'browThickness', 'browHeight', 'browColor', 'browPiercing'] },
  { id: 'nose', fields: ['noseShape', 'noseWidth', 'noseLength', 'nosePiercing'] },
  { id: 'mouth', fields: ['lips', 'mouthWidth', 'lipColor', 'lipPiercing'] },
  { id: 'cheeks', fields: ['cheekFullness', 'cheekbones', 'blush', 'freckles'] },
  { id: 'jaw', fields: ['jawWidth', 'jawShape'] },
  { id: 'chin', fields: ['chinLength', 'chinWidth', 'chinCleft'] },
  { id: 'ears', fields: ['earSize', 'earrings', 'earPiercings', 'metal'] },
  { id: 'extras', fields: ['glasses', 'scar', 'mole'] },
  { id: 'clothes', fields: ['top', 'topColor'] },
];

// Numeric value of a scale field (-1 / 0 / 1, or -2..2 for five options).
export function numeric(a, key) {
  const opts = FIELDS[key].options;
  return opts.indexOf(a[key]) - Math.floor(opts.length / 2);
}

export function defaultAppearance(sex = 'male') {
  const a = { name: '' };
  for (const [key, f] of Object.entries(FIELDS)) {
    if (!f.options) continue;
    a[key] = f.scale ? f.options[Math.floor(f.options.length / 2)] : f.options[0];
  }
  Object.assign(a, {
    sex,
    skin: 'light',
    hairStyle: sex === 'female' ? 'long' : 'short',
    hairColor: 'darkBrown',
    lashes: sex === 'female' ? 'long' : 'short',
    browShape: sex === 'female' ? 'softArch' : 'straight',
    browThickness: sex === 'female' ? 'thin' : 'medium',
    lips: sex === 'female' ? 'full' : 'medium',
  });
  return a;
}

// Change one choice field by +1 / -1 (wrapping around).
export function stepField(a, key, dir) {
  const opts = FIELDS[key].options;
  const i = opts.indexOf(a[key]);
  a[key] = opts[(i + dir + opts.length) % opts.length];
}

const pick = (list, rnd) => list[Math.floor(rnd() * list.length)];
const chance = (p, rnd) => rnd() < p;

// A random look for the current sex. The name is kept.
export function randomAppearance(current, rnd = Math.random) {
  const sex = current.sex;
  const female = sex === 'female';
  const a = { ...defaultAppearance(sex), name: current.name };
  for (const [key, f] of Object.entries(FIELDS)) {
    if (f.options && key !== 'sex') a[key] = pick(f.options, rnd);
  }
  const naturalHair = ['black', 'darkBrown', 'brown', 'lightBrown', 'blonde', 'platinum', 'ginger', 'auburn', 'gray'];
  a.hairColor = chance(0.12, rnd) ? pick(['blue', 'red', 'green', 'pink', 'purple', 'white'], rnd) : pick(naturalHair, rnd);
  a.hairStyle = female
    ? pick(['long', 'long', 'bob', 'ponytail', 'bun', 'curly', 'afro', 'sidePart', 'short', 'buzz'], rnd)
    : pick(['short', 'short', 'sidePart', 'slicked', 'buzz', 'curly', 'afro', 'mohawk', 'bald', 'long', 'ponytail'], rnd);
  a.facialHair = female ? 'none' : pick(['none', 'none', 'stubble', 'mustache', 'goatee', 'beard'], rnd);
  a.lashes = female ? (chance(0.8, rnd) ? 'long' : 'short') : chance(0.2, rnd) ? 'long' : 'short';
  a.lipColor = female && chance(0.5, rnd) ? pick(['nude', 'pink', 'red', 'plum'], rnd) : 'natural';
  a.browColor = chance(0.8, rnd) ? 'matchHair' : pick(FIELDS.browColor.options, rnd);
  a.wrinkles = chance(0.25, rnd) ? pick(['light', 'deep'], rnd) : 'none';
  a.darkCircles = chance(0.3, rnd) ? pick(['light', 'heavy'], rnd) : 'none';
  a.blush = chance(0.3, rnd) ? pick(['light', 'rosy'], rnd) : 'none';
  a.freckles = chance(0.25, rnd) ? pick(['some', 'many'], rnd) : 'none';
  a.chinCleft = chance(0.15, rnd) ? 'cleft' : 'none';
  a.earrings = chance(female ? 0.6 : 0.2, rnd) ? pick(['studs', 'smallHoops', 'bigHoops', 'dangles'], rnd) : 'none';
  a.earPiercings = chance(0.15, rnd) ? pick(['helix', 'industrial', 'several'], rnd) : 'none';
  a.nosePiercing = chance(0.12, rnd) ? pick(['stud', 'ring', 'septum'], rnd) : 'none';
  a.lipPiercing = chance(0.08, rnd) ? pick(['ring', 'labret', 'snakeBites'], rnd) : 'none';
  a.browPiercing = chance(0.08, rnd) ? 'bar' : 'none';
  a.glasses = chance(0.25, rnd) ? pick(['round', 'square', 'sunglasses'], rnd) : 'none';
  a.scar = chance(0.15, rnd) ? pick(['eyebrow', 'cheek', 'lip', 'nose'], rnd) : 'none';
  a.mole = chance(0.2, rnd) ? pick(['cheek', 'lip', 'chin'], rnd) : 'none';
  return a;
}
