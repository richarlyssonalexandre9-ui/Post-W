// House, upper floor (where the prologue starts).
//
// Grid: x grows to the right along a row, y grows down the rows.
// On screen, x goes down-right and y goes down-left; row 0 and column 0 are the
// back walls (top of the screen).
//
// Legend: '#' wall, 'W' wall with window, '.' wood floor, ',' bathroom tiles,
// ':' old boards, 'd' doorway, '>' stairwell going down.

export default {
  id: 'house_f1',
  floor: 1,
  legend: {
    '#': { kind: 'wall' },
    'W': { kind: 'wall', feature: 'window' },
    '.': { kind: 'floor', floor: 'wood' },
    ',': { kind: 'floor', floor: 'tile' },
    ':': { kind: 'floor', floor: 'boards' },
    'd': { kind: 'door', floor: 'wood' },
    '>': { kind: 'stairs', floor: 'wood' },
  },
  grid: [
    '##W##W###W##',
    '#.....#,,,,#',
    'W.....#,,,,#',
    '#.....#,,,,#',
    '#.....##d###',
    '#.....d....#',
    '#######....#',
    '#:::::#..>>#',
    'W:::::d..>>#',
    '#:::::#..>>#',
    '############',
  ],
  // Rooms are found automatically (areas enclosed by walls); `at` picks one tile of each.
  rooms: [
    { id: 'bedroom', at: [3, 3], wall: 'paintBlue' },
    { id: 'bathroom', at: [8, 2], wall: 'bathroom' },
    { id: 'hallway', at: [8, 6], wall: 'paintCream' },
    { id: 'storage', at: [3, 8], wall: 'paintGrey' },
  ],
  // Stairs: footprint (x0..x1, y0..y1), how they look ('down' = stairwell), and the link.
  // Walking into `zone` in the `enter` direction (or clicking the stairs) changes floor.
  stairs: [
    {
      x0: 9, y0: 7, x1: 11, y1: 10, dir: 'down', steps: 12, drop: 56,
      zone: { x0: 9.2, y0: 6.45, x1: 10.8, y1: 6.9 },
      enter: [0, 1],
      to: { map: 'house_f0', x: 10, y: 10.75, facing: 'SW' },
    },
  ],
  // x, y = footprint corner (smallest x and y), in tiles.
  objects: [
    // Bedroom
    { type: 'bed', x: 1.3, y: 1.0 },
    { type: 'nightstand', x: 2.8, y: 1.0 },
    { type: 'desk', x: 4.3, y: 1.0 },
    { type: 'desk_chair', x: 4.75, y: 1.75 },
    { type: 'wardrobe', x: 1.0, y: 4.2, front: 'x' },
    { type: 'plant', x: 5.45, y: 4.4 },
    // Bathroom
    { type: 'shower', x: 7.0, y: 1.0 },
    { type: 'sink', x: 8.2, y: 1.0 },
    { type: 'toilet', x: 9.6, y: 1.0 },
    { type: 'laundry_basket', x: 10.5, y: 3.4 },
    // Hallway
    { type: 'console_table', x: 9.3, y: 5.0 },
    { type: 'plant', x: 10.5, y: 5.05 },
    { type: 'stair_railing', x: 8.9, y: 7.0, front: 'x' },
    // Storage room
    { type: 'boxes_tall', x: 1.1, y: 7.05 },
    { type: 'box', x: 1.8, y: 7.1 },
    { type: 'shelf', x: 3.2, y: 7.0 },
    { type: 'armchair', x: 1.05, y: 8.4, front: 'x' },
    { type: 'box', x: 4.9, y: 9.25 },
  ],
  decals: [
    { type: 'rug_red', x: 2.9, y: 3.0, w: 2.2, d: 1.8 },
    { type: 'mat_blue', x: 7.1, y: 2.15, w: 0.8, d: 0.45 },
    { type: 'runner_green', x: 7.3, y: 5.3, w: 1.4, d: 4.4 },
  ],
  spawn: { x: 3.6, y: 2.5, facing: 'SE' },
};
