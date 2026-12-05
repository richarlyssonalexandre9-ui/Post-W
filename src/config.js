// Logical resolution (scaled up by an integer factor on screen).
export const VIEW_W = 480;
export const VIEW_H = 270;

// Art resolution: art pixels per "model px". Models and heights are authored in model px
// (1/16 of a tile); the art is drawn at ART times that resolution.
export const ART = 2;

// Isometric grid: a floor tile is a 64x32 diamond of art pixels, 1 tile ~ 1 meter.
export const TILE_W = 32 * ART;
export const TILE_H = 16 * ART;

// Walls (heights in model px: 16 per tile).
export const WALL_H = 48;
export const WALL_CUT_H = 8;
export const WALL_T = 0.2; // wall thickness (tiles); walls run through the middle of wall tiles
export const DOOR_TOP = 35; // top of doorways (model px)
export const WALL_ANIM_SPEED = 240; // px per second

// Player.
export const WALK_SPEED = 3; // tiles per second
export const RUN_SPEED = 5; // tiles per second
export const PLAYER_RADIUS = 0.2; // half-size of the collision box, in tiles
export const PLAYER_HEIGHT = 32; // model px, used for depth sorting

// Camera zoom (mouse wheel): world pixels are drawn at an integer number of device pixels,
// from 1x (default, the whole floor fits) up to ZOOM_MAX times that.
export const ZOOM_MAX = 3;
// World scale (device px per art px) at 1x zoom for a UI scale S, and at the max zoom.
export const zoomMin = (S) => Math.max(1, Math.floor(S / ART));
export const zoomMax = (S) => Math.max(zoomMin(S), Math.floor((S * ZOOM_MAX) / ART));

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
