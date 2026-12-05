import { FIXED_STEP, VIEW_W, VIEW_H, BG_COLOR, STICK, zoomMin } from './config.js';
import { UI } from './art/palette.js';
import { createScreen } from './engine/screen.js';
import { createRenderer } from './engine/renderer.js';
import { createInput } from './input/input.js';
import { createJoystick } from './input/joystick.js';
import { startLoop } from './core/loop.js';
import { createPlayMode } from './core/play.js';
import { loadSettings } from './core/settings.js';
import { createWorld } from './world/world.js';
import { createPlayer, placePlayer } from './entities/player.js';
import { setCharacterAppearance } from './art/character.js';
import { createMenu, updateMenu, drawMenu, menuItems } from './ui/menu.js';
import { ZOOM_BUTTONS } from './ui/hud.js';
import { createCreator, resetCreator, updateCreator, drawCreator, creatorPointerUp, creatorRect } from './ui/creator.js';
import { drawDebugWorld } from './ui/debug.js';
import houseDownstairs from './data/maps/house_f0.js';
import houseUpstairs from './data/maps/house_f1.js';

const MAPS = { house_f0: houseDownstairs, house_f1: houseUpstairs };
const START_MAP = 'house_f1';
const FADE_TIME = 0.3; // seconds for each half of a floor change

const params = new URLSearchParams(location.search);
const DEBUG_ALLOWED = params.has('debug');

const screen = createScreen(document.getElementById('game'));
const input = createInput(screen);
const joystick = createJoystick(screen, input);

// Zoom: k = device pixels per world pixel (integer), S = device pixels per UI pixel.
const view = {
  k: zoomMin(screen.scale),
  get S() { return screen.scale; },
};

// Every floor keeps its own world state and pre-rendered art.
const floors = {};
for (const [id, map] of Object.entries(MAPS)) {
  const world = createWorld(map);
  floors[id] = { world, renderer: createRenderer(screen.ctx, world, view) };
}

const start = floors[START_MAP];
const player = createPlayer(start.world.spawn);

const game = {
  mode: 'menu', // 'menu' | 'create' (character creator) | 'play'
  menu: createMenu(),
  creator: createCreator(),
  protagonist: null, // { name, appearance } chosen in the character creator
  time: 0,
  view,
  world: start.world,
  renderer: start.renderer,
  player,
  settings: loadSettings(), // Options menu choices (control scheme), saved in the browser
  // The chosen control scheme decides hints, labels and on-screen buttons; all inputs work.
  get touch() {
    return this.settings.controls === 'touch';
  },
  marker: null,
  hoverTile: null,
  hoverObject: null, // interactive object under the mouse
  nearObject: null, // interactive object E would examine
  highlight: null, // object drawn with a light outline
  dialog: null, // open text box
  hintAlpha: 1,
  debug: DEBUG_ALLOWED,
  transition: null, // { phase: 'out' | 'in', t, onMid }: fade out, run onMid, fade in
};

function enterFloor(mapId, x, y, facing) {
  const f = floors[mapId];
  game.world = f.world;
  game.renderer = f.renderer;
  placePlayer(player, x, y, facing);
  player.room = f.world.roomAt(x, y);
  f.world.updateWalls(0, player.room, true);
  f.renderer.updateCamera(player, 0, true);
  game.marker = null;
}

function startNewGame() {
  if (game.protagonist) setCharacterAppearance(game.protagonist.appearance);
  const spawn = floors[START_MAP].world.spawn;
  enterFloor(START_MAP, spawn.x, spawn.y, spawn.facing);
  player.stairsArmed = true;
  player.distance = 0;
  game.dialog = null;
  game.hintAlpha = 1;
  game.mode = 'play';
}

function openCreator() {
  resetCreator(game.creator);
  game.mode = 'create';
}

// Fade to black, run onMid (swap floors, start the game...), fade back in.
function fadeThrough(onMid) {
  game.transition = { phase: 'out', t: 0, onMid };
}

enterFloor(START_MAP, player.x, player.y, player.facing);
player.stairsArmed = true;

const play = createPlayMode({ game, player, input, screen, view, joystick, debugAllowed: DEBUG_ALLOWED, enterFloor, fadeThrough });

function update(dt) {
  game.time += dt;
  const tr = game.transition;

  if (tr) {
    // Floor change: fade out, swap floors, fade in. No control meanwhile.
    tr.t += dt;
    if (tr.phase === 'out' && tr.t >= FADE_TIME) {
      tr.onMid();
      tr.phase = 'in';
      tr.t = 0;
    } else if (tr.phase === 'in' && tr.t >= FADE_TIME) {
      game.transition = null;
    }
  } else if (game.mode === 'menu') {
    const action = updateMenu(game.menu, input, game.settings);
    if (action === 'new_game') fadeThrough(openCreator);
  } else if (game.mode === 'create') {
    const action = updateCreator(game.creator, input, dt);
    if (action === 'back') fadeThrough(() => { game.mode = 'menu'; });
    if (action === 'start') {
      const a = game.creator.a;
      game.protagonist = { name: a.name.trim(), appearance: { ...a, name: a.name.trim() } };
      fadeThrough(startNewGame);
    }
  } else {
    play.updatePlay(dt);
  }

  if (game.mode === 'play') play.updateZoom();

  const { world, renderer } = game;
  if (game.marker) game.marker.t += dt;
  const room = world.roomAt(player.x, player.y);
  if (room >= 0) player.room = room;
  world.updateWalls(dt, player.room);
  renderer.updateCamera(player, dt);
  play.updateHover();
  joystick.setEnabled(game.mode === 'play' && game.touch && !game.dialog && !game.transition);

  input.endStep();
}

// Page background matches the canvas edges (darker while the menu overlay is up).
let pageBg = null;
function updatePageBackground() {
  const bg = game.mode === 'menu' ? UI.pageMenu : game.mode === 'create' ? UI.panel : BG_COLOR;
  if (bg !== pageBg) {
    document.body.style.background = bg;
    document.documentElement.style.background = bg;
    pageBg = bg;
  }
}

let fps = 60;
function render(dt) {
  updatePageBackground();
  if (dt > 0) fps += (1 / dt - fps) * 0.05;
  const ctx = screen.ctx;
  const underlay = game.debug && game.mode === 'play' ? (c) => drawDebugWorld(c, game) : null;
  if (game.mode !== 'create') game.renderer.draw(game, dt, underlay);

  screen.uiTransform();
  if (game.mode === 'menu') drawMenu(ctx, game.menu, game);
  else if (game.mode === 'create') drawCreator(ctx, game.creator, game);
  else play.drawUI(ctx, fps);
  const tr = game.transition;
  if (tr) {
    const a = tr.phase === 'out' ? tr.t / FADE_TIME : 1 - tr.t / FADE_TIME;
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, Math.min(1, a))})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

// The name field needs focus inside the tap itself (phones only open the keyboard then).
for (const type of ['pointerup', 'click']) {
  screen.canvas.addEventListener(type, (e) => {
    if (game.mode !== 'create' || game.transition) return;
    const v = screen.toView(e.clientX, e.clientY);
    creatorPointerUp(game.creator, v.x, v.y);
  });
}

startLoop(update, render, FIXED_STEP);

// Handle for debugging and automated tests.
window.__game = {
  game,
  player,
  view,
  // Zoom level relative to the default (1 = the whole floor fits).
  zoom: () => view.k / zoomMin(screen.scale),
  get world() {
    return game.world;
  },
  // Client position of a creator tab / field / button center (for automated tests).
  creatorClient(kind, id) {
    const r = creatorRect(game.creator, kind, id);
    return screen.toClient(r.x + r.w / 2, r.y + r.h / 2);
  },
  // Client position of the touch stick's center (for automated tests).
  stickClient() {
    return screen.toClient(STICK.x, STICK.y);
  },
  // Client position of an on-screen zoom button's center (for automated tests).
  zoomButtonClient(id) {
    const b = ZOOM_BUTTONS.find((z) => z.id === id);
    return screen.toClient(b.x + b.w / 2, b.y + b.h / 2);
  },
  // Client position of a menu option's center (for automated tests).
  menuItemClient(id) {
    const it = menuItems(game.menu).find((m) => m.id === id);
    return it ? screen.toClient(it.x + it.w / 2, it.y + it.h / 2) : null;
  },
  worldToClient(x, y, z = 0) {
    const v = game.renderer.worldToView(x, y, z);
    return screen.toClient(v.x, v.y);
  },
  enterFloor,
};
