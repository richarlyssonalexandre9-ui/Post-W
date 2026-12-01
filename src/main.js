import { FIXED_STEP } from './config.js';
import { createScreen } from './engine/screen.js';
import { createRenderer } from './engine/renderer.js';
import { createInput } from './input/input.js';
import { startLoop } from './core/loop.js';
import { createWorld } from './world/world.js';
import { createPlayer, updatePlayer, walkTo } from './entities/player.js';
import { buildCharacterFrames } from './art/character.js';
import { drawTitle, drawHint } from './ui/hud.js';
import { drawDebug, drawDebugFloor } from './ui/debug.js';
import houseUpstairs from './data/maps/house_f1.js';

const params = new URLSearchParams(location.search);
const DEBUG_ALLOWED = params.has('debug');

const screen = createScreen(document.getElementById('game'));
const input = createInput(screen);
const world = createWorld(houseUpstairs);
buildCharacterFrames();
const renderer = createRenderer(screen.ctx, world);
const player = createPlayer(world.spawn);

const game = {
  mode: 'title',
  time: 0,
  world,
  player,
  touch: window.matchMedia('(pointer: coarse)').matches,
  marker: null,
  hoverTile: null,
  hintAlpha: 1,
  debug: DEBUG_ALLOWED,
};

player.room = world.roomAt(player.x, player.y);
world.updateWalls(0, player.room, true);
renderer.updateCamera(player, 0, true);

function update(dt) {
  game.time += dt;

  if (game.mode === 'title') {
    if (input.pointer.clicked || input.anyKeyPressed()) {
      game.mode = 'play';
      if (input.pointer.clicked) game.touch = input.pointer.type !== 'mouse';
    }
  } else {
    if (DEBUG_ALLOWED && input.pressed('debug')) game.debug = !game.debug;

    if (input.pointer.clicked) {
      game.touch = input.pointer.type !== 'mouse';
      const p = renderer.viewToWorld(input.pointer.clickX, input.pointer.clickY);
      const dest = walkTo(player, world, p.x, p.y);
      game.marker = dest ? { x: dest.x, y: dest.y, t: 0 } : null;
    }

    updatePlayer(player, world, input, dt);

    // Controls hint fades out once the player has walked around a bit.
    if (player.distance > 6) game.hintAlpha = Math.max(0, game.hintAlpha - dt);
  }

  if (game.marker) game.marker.t += dt;

  const room = world.roomAt(player.x, player.y);
  if (room >= 0) player.room = room;
  world.updateWalls(dt, player.room);
  renderer.updateCamera(player, dt);

  // Hovered tile (mouse only).
  game.hoverTile = null;
  if (game.mode === 'play' && input.pointer.inside && input.pointer.type === 'mouse') {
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
  renderer.draw(game, dt, underlay);
  if (game.mode === 'title') drawTitle(ctx, game);
  else {
    drawHint(ctx, game);
    if (game.debug) drawDebug(ctx, game, renderer, fps);
  }
}

startLoop(update, render, FIXED_STEP);

// Handle for debugging and automated tests.
window.__game = {
  game,
  world,
  player,
  worldToClient(x, y) {
    const v = renderer.worldToView(x, y);
    return screen.toClient(v.x, v.y);
  },
};
