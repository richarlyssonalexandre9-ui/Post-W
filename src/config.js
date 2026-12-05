// Logical resolution (scaled up by an integer factor on screen).
export const VIEW_W = 480;
export const VIEW_H = 270;

// Isometric grid: a floor tile is a 32x16 diamond, 1 tile ~ 1 meter.
export const TILE_W = 32;
export const TILE_H = 16;

// Walls (in pixels of height).
export const WALL_H = 48;
export const WALL_CUT_H = 8;
export const WALL_ANIM_SPEED = 240; // px per second

// Player.
export const WALK_SPEED = 3; // tiles per second
export const RUN_SPEED = 5; // tiles per second
export const PLAYER_RADIUS = 0.2; // half-size of the collision box, in tiles
export const PLAYER_HEIGHT = 32; // px, used for depth sorting

// Camera zoom (mouse wheel): world pixels are drawn at an integer number of device pixels,
// from 1x (default, the whole floor fits) up to ZOOM_MAX times that.
export const ZOOM_MAX = 3;

// Left analog stick (touch scheme): screen position (UI px) and feel.
export const STICK = {
  x: 48, // center of the base
  y: 214,
  radius: 28, // base drawn on screen
  knob: 11, // knob drawn on screen
  travel: 20, // how far the knob moves from the center
  grab: 44, // touching within this distance of the center grabs the stick
  deadzone: 0.18, // below this the stick does nothing
  run: 0.9, // pushed this far (or more): run
};

// Interaction.
export const REACH = 0.6; // max distance (tiles) from the player to an object's footprint

export const FIXED_STEP = 1 / 60;
export const BG_COLOR = '#16141b';

// Keybindings use KeyboardEvent.code (physical keys, layout independent).
export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  run: ['ShiftLeft', 'ShiftRight'],
  interact: ['KeyE'],
  confirm: ['KeyE', 'Space', 'Enter'],
  pause: ['Escape'],
  tab: ['Tab'], // next tab in the character creator (with Shift: previous)
  debug: ['F3'],
};
