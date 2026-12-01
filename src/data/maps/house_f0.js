// House, ground floor.
//
// Same coordinates as the upper floor: the staircase (x 9-10, y 7-9) sits right under the
// upstairs stairwell. The ground floor reaches two rows further south (entrance hall).
//
// Legend: '#' wall, 'W' wall with window, 'D' front door (closed, does not open yet),
// '.' wood floor, ';' kitchen checker tiles, ',' bathroom tiles, 'd' doorway,
// '>' staircase going up, ' ' outside.

export default {
  id: 'house_f0',
  floor: 0,
  legend: {
    '#': { kind: 'wall' },
    'W': { kind: 'wall', feature: 'window' },
    'D': { kind: 'wall', feature: 'door' },
    '.': { kind: 'floor', floor: 'wood' },
    ';': { kind: 'floor', floor: 'checker' },
    ',': { kind: 'floor', floor: 'tile' },
    'd': { kind: 'door', floor: 'wood' },
    '>': { kind: 'stairs', floor: 'wood' },
  },
  grid: [
    '##W##W###W##',
    '#.....#;;;;#',
    'W.....#;;;;#',
    '#.....d;;;;#',
    '#.....#;;;;#',
    '#.....##d###',
    '#.....d....#',
    '#######..>>#',
    '#,,,#....>>#',
    'W,,,d....>>#',
    '#####......#',
    '    D......#',
    '    ########',
  ],
  rooms: [
    { id: 'living_room', at: [3, 3], wall: 'paintSage' },
    { id: 'kitchen', at: [8, 2], wall: 'kitchen' },
    { id: 'hall', at: [7, 10], wall: 'paintCream' },
    { id: 'half_bath', at: [2, 8], wall: 'bathroom' },
  ],
  stairs: [
    {
      x0: 9, y0: 7, x1: 11, y1: 10, dir: 'up',
      zone: { x0: 9.2, y0: 10.1, x1: 10.8, y1: 10.55 },
      enter: [0, -1],
      to: { map: 'house_f1', x: 10, y: 6.3, facing: 'NE' },
    },
  ],
  objects: [
    // Living room
    { type: 'tv_stand', x: 2.5, y: 1.0 },
    { type: 'coffee_table', x: 2.7, y: 2.3 },
    { type: 'sofa', x: 2.2, y: 3.35, front: '-y' },
    { type: 'floor_lamp', x: 1.15, y: 1.15 },
    { type: 'shelf', x: 1.0, y: 4.9, front: 'x', examine: 'bookshelf' },
    { type: 'plant', x: 5.4, y: 1.1 },
    // Kitchen
    { type: 'fridge', x: 7.0, y: 1.0 },
    { type: 'counter', x: 7.8, y: 1.0 },
    { type: 'stove', x: 8.8, y: 1.0 },
    { type: 'kitchen_sink', x: 9.6, y: 1.0 },
    { type: 'kitchen_table', x: 8.3, y: 2.6 },
    { type: 'chair', x: 7.75, y: 2.78, front: 'x' },
    { type: 'chair', x: 9.6, y: 2.78, front: '-x' },
    { type: 'chair', x: 8.68, y: 3.5, front: '-y' },
    // Half bath
    // Wall-mounted things (the mirror) go on outer walls, which never get cut down.
    { type: 'sink', x: 1.0, y: 8.05, front: 'x' },
    { type: 'toilet', x: 2.5, y: 8.0 },
    // Hall
    { type: 'stairs_up', x: 9, y: 7 },
    { type: 'bench', x: 5.2, y: 8.0 },
    { type: 'coat_rack', x: 5.1, y: 10.1 },
    { type: 'plant', x: 10.5, y: 11.5 },
  ],
  decals: [
    { type: 'rug_red', x: 1.9, y: 1.9, w: 2.6, d: 2.5 },
    { type: 'runner_green', x: 7.25, y: 6.2, w: 1.5, d: 3.6 },
    { type: 'doormat', x: 5.1, y: 10.9, w: 0.65, d: 0.95 },
  ],
  spawn: { x: 7.5, y: 10.5, facing: 'SE' },
};
