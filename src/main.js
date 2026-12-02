import { FIXED_STEP, VIEW_W, VIEW_H, ZOOM_MAX, BG_COLOR } from './config.js';
import { UI } from './art/palette.js';
import { createScreen } from './engine/screen.js';
import { createRenderer } from './engine/renderer.js';
import { createInput } from './input/input.js';
import { startLoop } from './core/loop.js';
import { t } from './core/i18n.js';
import { createWorld } from './world/world.js';
import { createPlayer, updatePlayer, walkTo, placePlayer } from './entities/player.js';
import { stairsAt, stairsEntry, checkStairs } from './systems/stairs.js';
import { isInteractive, inReach, nearestInteractive, faceObject, approachPoint, objectName, objectText } from './systems/interaction.js';
import { buildCharacterFrames } from './art/character.js';
import { drawHint, drawObjectLabel } from './ui/hud.js';
import { createMenu, updateMenu, drawMenu, menuItems } from './ui/menu.js';
import { openDialog, updateDialog, drawDialog } from './ui/dialog.js';
import { drawDebugText, drawDebugWorld } from './ui/debug.js';
import houseDownstairs from './data/maps/house_f0.js';
import houseUpstairs from './data/maps/house_f1.js';

const MAPS = { house_f0: houseDownstairs, house_f1: houseUpstairs };
const START_MAP = 'house_f1';
const FADE_TIME = 0.3; // seconds for each half of a floor change
const ARRIVE_REACH = 0.75; // how close a click-to-examine walk must end to the object

const params = new URLSearchParams(location.search);
const DEBUG_ALLOWED = params.has('debug');

const screen = createScreen(document.getElementById('game'));
const input = createInput(screen);
buildCharacterFrames();

// Zoom: k = device pixels per world pixel (integer), S = device pixels per UI pixel.
const view = {
  k: screen.scale,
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
  mode: 'menu', // 'menu' | 'play'
  menu: createMenu(),
  time: 0,
  view,
  world: start.world,
  renderer: start.renderer,
  player,
  touch: window.matchMedia('(pointer: coarse)').matches,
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
  const spawn = floors[START_MAP].world.spawn;
  enterFloor(START_MAP, spawn.x, spawn.y, spawn.facing);
  player.stairsArmed = true;
  player.distance = 0;
  game.dialog = null;
  game.hintAlpha = 1;
  game.mode = 'play';
}

// Fade to black, run onMid (swap floors, start the game...), fade back in.
function fadeThrough(onMid) {
  game.transition = { phase: 'out', t: 0, onMid };
}

enterFloor(START_MAP, player.x, player.y, player.facing);
player.stairsArmed = true;

// --- Zoom ----------------------------------------------------------------------------

let lastS = screen.scale;

function setZoom(k) {
  const S = screen.scale;
  const nk = Math.max(S, Math.min(S * ZOOM_MAX, k));
  if (nk === view.k) return;
  game.renderer.zoomChanged(view.k, nk);
  view.k = nk;
}

function updateZoom() {
  // Window resized: keep the same zoom factor.
  if (screen.scale !== lastS) {
    view.k = Math.max(screen.scale, Math.round((view.k / lastS) * screen.scale));
    lastS = screen.scale;
    game.renderer.updateCamera(player, 0, true);
  }
  const steps = input.zoomSteps();
  if (steps) setZoom(view.k + steps);
}

// --- Interaction ---------------------------------------------------------------------

function examine(o) {
  faceObject(player, o);
  player.path = [];
  player.target = null;
  player.examineTarget = null;
  game.marker = null;
  game.dialog = openDialog(objectName(o), objectText(o));
}

function handleClick() {
  const { world, renderer } = game;
  const vx = input.pointer.clickX;
  const vy = input.pointer.clickY;
  game.touch = input.pointer.type !== 'mouse';

  // What was clicked: an object (walk up to it; examine it if it is interactive),
  // stairs (walk to them and use them), or the floor.
  let target = renderer.viewToWorld(vx, vy);
  let stairs = null;
  let object = null;
  const hit = renderer.pick(vx, vy);
  if (hit && hit.kind === 'object') {
    const o = hit.object;
    stairs = stairsAt(world, (o.x0 + o.x1) / 2, (o.y0 + o.y1) / 2);
    if (!stairs) {
      if (isInteractive(o) && inReach(player, o)) {
        examine(o);
        return;
      }
      object = o;
      target = approachPoint(world, o, player);
    }
  } else {
    stairs = stairsAt(world, target.x, target.y);
  }
  if (stairs) target = stairsEntry(stairs);

  const dest = walkTo(player, world, target.x, target.y);
  player.stairsTarget = dest ? stairs : null;
  player.examineTarget = dest && object && isInteractive(object) ? object : null;
  game.marker = dest ? { x: dest.x, y: dest.y, t: 0 } : null;
}

function updatePlay(dt) {
  if (DEBUG_ALLOWED && input.pressed('debug')) game.debug = !game.debug;

  if (game.dialog) {
    game.dialog = updateDialog(game.dialog, input, dt);
    return;
  }

  if (input.pointer.clicked) handleClick();
  else if (input.pressed('interact') && game.nearObject) {
    examine(game.nearObject);
    return;
  }

  updatePlayer(player, game.world, input, dt);

  // Arrived next to an object the player clicked on.
  const o = player.examineTarget;
  if (o && !player.path.length) {
    player.examineTarget = null;
    if (inReach(player, o, ARRIVE_REACH)) {
      examine(o);
      return;
    }
  }

  const link = checkStairs(game.world, player);
  if (link) {
    const to = link.to;
    fadeThrough(() => enterFloor(to.map, to.x, to.y, to.facing));
    player.path = [];
    player.target = null;
    player.moving = false;
    player.anim = 0;
    game.marker = null;
  }

  // Controls hint fades out once the player has walked around a bit.
  if (player.distance > 6) game.hintAlpha = Math.max(0, game.hintAlpha - dt);
}

function updateHover() {
  const { world, renderer } = game;
  game.hoverTile = null;
  game.hoverObject = null;
  game.nearObject = null;
  const playing = game.mode === 'play' && !game.transition && !game.dialog;
  if (playing && input.pointer.inside && input.pointer.type === 'mouse') {
    const hit = renderer.pick(input.pointer.x, input.pointer.y);
    if (hit && hit.kind === 'object' && isInteractive(hit.object)) game.hoverObject = hit.object;
    else {
      const w = renderer.viewToWorld(input.pointer.x, input.pointer.y);
      const tile = world.tileAt(Math.floor(w.x), Math.floor(w.y));
      if (tile && (tile.kind === 'floor' || tile.kind === 'door')) game.hoverTile = tile;
    }
  }
  if (playing && !game.touch) game.nearObject = nearestInteractive(world, player);
  game.highlight = game.hoverObject || game.nearObject;
  screen.canvas.style.cursor = game.hoverObject ? 'pointer' : 'default';
}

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
    if (input.pointer.clicked) game.touch = input.pointer.type !== 'mouse';
    else if (input.anyKeyPressed()) game.touch = false;
    const action = updateMenu(game.menu, input);
    if (action === 'new_game') fadeThrough(startNewGame);
  } else {
    updatePlay(dt);
  }

  if (game.mode === 'play') updateZoom();

  const { world, renderer } = game;
  if (game.marker) game.marker.t += dt;
  const room = world.roomAt(player.x, player.y);
  if (room >= 0) player.room = room;
  world.updateWalls(dt, player.room);
  renderer.updateCamera(player, dt);
  updateHover();

  input.endStep();
}

// Page background matches the canvas edges (darker while the menu overlay is up).
let pageBg = null;
function updatePageBackground() {
  const bg = game.mode === 'menu' ? UI.pageMenu : BG_COLOR;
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
  game.renderer.draw(game, dt, underlay);

  screen.uiTransform();
  if (game.mode === 'menu') drawMenu(ctx, game.menu, game);
  else {
    const h = game.highlight;
    if (h) {
      const v = game.renderer.worldToView((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, h.z1);
      const name = objectName(h);
      drawObjectLabel(ctx, h === game.hoverObject ? name : t('hint.examine', { name }), v.x, v.y);
    }
    if (game.dialog) drawDialog(ctx, game.dialog);
    else drawHint(ctx, game);
    if (game.debug) drawDebugText(ctx, game, fps);
  }
  const tr = game.transition;
  if (tr) {
    const a = tr.phase === 'out' ? tr.t / FADE_TIME : 1 - tr.t / FADE_TIME;
    ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, Math.min(1, a))})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

startLoop(update, render, FIXED_STEP);

// Handle for debugging and automated tests.
window.__game = {
  game,
  player,
  view,
  get world() {
    return game.world;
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
};
