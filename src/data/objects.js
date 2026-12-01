// Object definitions. `size` is [width along x, depth along y] in tiles, authored with
// the object's front facing +y. Placing an object with `front: 'x'` turns it to face +x
// (its footprint becomes [depth, width]). `model` names a model in src/art/furniture.js.
// Objects are solid unless `solid: false`.

export const OBJECTS = {
  bed: { size: [1.4, 2.0], model: 'bed' },
  nightstand: { size: [0.5, 0.45], model: 'nightstand' },
  wardrobe: { size: [1.0, 0.55], model: 'wardrobe' },
  desk: { size: [1.4, 0.6], model: 'desk' },
  desk_chair: { size: [0.45, 0.45], model: 'deskChair' },
  plant: { size: [0.4, 0.4], model: 'plant' },
  shower: { size: [1.0, 1.0], model: 'shower' },
  sink: { size: [0.7, 0.45], model: 'sink' },
  toilet: { size: [0.45, 0.6], model: 'toilet' },
  laundry_basket: { size: [0.35, 0.35], model: 'basket' },
  console_table: { size: [0.9, 0.35], model: 'consoleTable' },
  stair_railing: { size: [3.0, 0.1], model: 'railing' },
  boxes_tall: { size: [0.6, 0.6], model: 'boxesTall' },
  box: { size: [0.5, 0.45], model: 'box' },
  shelf: { size: [1.4, 0.4], model: 'shelf' },
  armchair: { size: [0.8, 0.75], model: 'armchair' },
};

// Floor decals (rugs, mats): drawn into the floor layer, never solid.
export const DECALS = {
  rug_red: 'rugRed',
  mat_blue: 'matBlue',
  runner_green: 'runnerGreen',
};
