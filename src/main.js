import { FIXED_STEP, VIEW_W, VIEW_H } from './config.js';
import { createScreen } from './engine/screen.js';
import { createRenderer } from './engine/renderer.js';
import { createInput } from './input/input.js';
import { startLoop } from './core/loop.js';
import { createWorld } from './world/world.js';
import { createPlayer, updatePlayer, walkTo, placePlayer } from './entities/player.js';
import { stairsAt, stairsEntry, checkStairs } from './systems/stairs.js';
import { buildCharacterFrames } from './art/character.js';
import { drawTitle, drawHint } from './ui/hud.js';
import { drawDebug, drawDebugFloor } from './ui/debug.js';
import houseDownstairs from './data/maps/house_f0.js';
import houseUpstairs from './data/maps/house_f1.js';

const MAPS = { house_f0: houseDownstairs, house_f1: houseUpstairs };
const START_MAP = 'house_f1';
const FADE_TIME = 0.3; // seconds for each half of a floor change

const params = new URLSearchParams(location.search);
const DEBUG_ALLOWED = params.has('debug');

const screen = createScreen(document.getElementById('game'));
const input = createInput(screen);
buildCharacterFrames();

// Every floor keeps its own world state and pre-rendered art.
const floors = {};
for (const [id, map] of Object.entries(MAPS)) {
  const world = createWorld(map);
  floors[id] = { world, renderer: createRenderer(screen.ctx, world) };
}

const start = floors[START_MAP];
const player = createPlayer(start.world.spawn);

const game = {
  mode: 'title',
  time: 0,
  world: start.world,
  renderer: start.renderer,
  player,
  touch: window.matchMedia('(pointer: coarse)').matches,
  marker: null,
  hoverTile: null,
  hintAlpha: 1,
  debug: DEBUG_ALLOWED,
  transition: null, // { phase: 'out' | 'in', t, to }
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

enterFloor(START_MAP, player.x, player.y, player.facing);
player.stairsArmed = true;

function handleClick() {
  const { world, renderer } = game;
  const vx = input.pointer.clickX;
  const vy = input.pointer.clickY;
  game.touch = input.pointer.type !== 'mouse';

  // What was clicked: an object (walk up to it), stairs (walk to them and use them), or the floor.
  let target = renderer.viewToWorld(vx, vy);
  let stairs = null;
  const hit = renderer.pick(vx, vy);
  if (hit && hit.kind === 'object') {
    const o = hit.object;
    target = { x: (o.x0 + o.x1) / 2, y: (o.y0 + o.y1) / 2 };
    stairs = stairsAt(world, target.x, target.y);
  } else {
    stairs = stairsAt(world, target.x, target.y);
  }
  if (stairs) target = stairsEntry(stairs);

  const dest = walkTo(player, world, target.x, target.y);
  player.stairsTarget = dest ? stairs : null;
  game.marker = dest ? { x: dest.x, y: dest.y, t: 0 } : null;
}

function update(dt) {
  game.time += dt;
  const tr = game.transition;

  if (tr) {
    // Floor change: fade out, swap floors, fade in. No control meanwhile.
    tr.t += dt;
    if (tr.phase === 'out' && tr.t >= FADE_TIME) {
      enterFloor(tr.to.map, tr.to.x, tr.to.y, tr.to.facing);
      tr.phase = 'in';
      tr.t = 0;
    } else if (tr.phase === 'in' && tr.t >= FADE_TIME) {
      game.transition = null;
    }
  } else if (game.mode === 'title') {
    if (input.pointer.clicked || input.anyKeyPressed()) {
      game.mode = 'play';
      if (input.pointer.clicked) game.touch = input.pointer.type !== 'mouse';
    }
  } else {
    if (DEBUG_ALLOWED && input.pressed('debug')) game.debug = !game.debug;
    if (input.pointer.clicked) handleClick();

    updatePlayer(player, game.world, input, dt);

    const link = checkStairs(game.world, player);
    if (link) {
      game.transition = { phase: 'out', t: 0, to: link.to };
      player.path = [];
      player.target = null;
      player.moving = false;
      player.anim = 0;
      game.marker = null;
    }

    // Controls hint fades out once the player has walked around a bit.
    if (player.distance > 6) game.hintAlpha = Math.max(0, game.hintAlpha - dt);
  }

  const { world, renderer } = game;
  if (game.marker) game.marker.t += dt;

  const room = world.roomAt(player.x, player.y);
  if (room >= 0) player.room = room;
  world.updateWalls(dt, player.room);
  renderer.updateCamera(player, dt);

  // Hovered tile (mouse only).
  game.hoverTile = null;
  if (game.mode === 'play' && !game.transition && input.pointer.inside && input.pointer.type === 'mouse') {
    const w = renderer.viewToWorld(input.pointer.x, input.pointer.y);
    const t = world.tileAt(Math.floor(w.x), Math.floor(w.y));
    if (t && (t.kind === 'floor' || t.kind === 'door')) game.hoverTile = t;
  }

  input.endStep();
}

let fps = 60;
function render(dt) {
  if (dt > 0) fps += (1 / dt - fps) * 0.05;
  const ctx = screen.ctx;
  const underlay = game.debug && game.mode === 'play' ? (c, cx, cy) => drawDebugFloor(c, game, cx, cy) : null;
  game.renderer.draw(game, dt, underlay);
  if (game.mode === 'title') drawTitle(ctx, game);
  else {
    drawHint(ctx, game);
    if (game.debug) drawDebug(ctx, game, game.renderer, fps);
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
  get world() {
    return game.world;
  },
  worldToClient(x, y, z = 0) {
    const v = game.renderer.worldToView(x, y, z);
    return screen.toClient(v.x, v.y);
  },
};
