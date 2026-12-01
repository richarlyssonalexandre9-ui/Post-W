// The player: keyboard movement (screen-relative WASD/arrows) and click-to-move.

import { WALK_SPEED, RUN_SPEED, PLAYER_RADIUS } from '../config.js';
import { moveWithCollision } from '../world/collision.js';
import { findPath } from '../world/pathfinding.js';
import { WALK_FRAMES } from '../art/character.js';

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    facing: spawn.facing || 'SE',
    moving: false,
    running: false,
    anim: 0,
    path: [],
    target: null,
    stuck: 0,
    room: -1,
    distance: 0,
    intent: { x: 0, y: 0 }, // direction the player is trying to move (world, normalized)
    stairsTarget: null, // stairs the player clicked on
    stairsArmed: true,
    examineTarget: null, // object the player clicked on (examined on arrival)
  };
}

export function placePlayer(p, x, y, facing) {
  p.x = x;
  p.y = y;
  p.facing = facing || p.facing;
  p.path = [];
  p.target = null;
  p.stairsTarget = null;
  p.examineTarget = null;
  p.stairsArmed = false;
  p.moving = false;
  p.anim = 0;
}

// Click-to-move. Returns the final destination, or null if nothing reachable.
export function walkTo(player, world, x, y) {
  const path = findPath(world, player, { x, y });
  player.path = path || [];
  player.target = path ? path[path.length - 1] : null;
  return player.target;
}

function updateFacing(p, dx, dy) {
  // Screen-space direction of the movement.
  const sx = (dx - dy) * 2;
  const sy = dx + dy;
  let ns = p.facing[0];
  let ew = p.facing[1];
  if (Math.abs(sy) > Math.abs(sx) * 0.15) ns = sy > 0 ? 'S' : 'N';
  if (Math.abs(sx) > Math.abs(sy) * 0.15) ew = sx > 0 ? 'E' : 'W';
  p.facing = ns + ew;
}

export function updatePlayer(p, world, input, dt) {
  const mv = input.moveVector();
  const running = input.held('run');
  const speed = running ? RUN_SPEED : WALK_SPEED;
  let dx = 0;
  let dy = 0;

  if (mv.x || mv.y) {
    // Keyboard wins over a click path. Screen right = world (1,-1), screen down = world (1,1).
    p.path = [];
    p.target = null;
    p.stairsTarget = null;
    p.examineTarget = null;
    const wx = mv.x + mv.y;
    const wy = mv.y - mv.x;
    const len = Math.hypot(wx, wy);
    dx = (wx / len) * speed * dt;
    dy = (wy / len) * speed * dt;
  } else if (p.path.length) {
    const wp = p.path[0];
    const ddx = wp.x - p.x;
    const ddy = wp.y - p.y;
    const dist = Math.hypot(ddx, ddy);
    const step = speed * dt;
    if (dist <= step) {
      dx = ddx;
      dy = ddy;
      p.path.shift();
      if (!p.path.length) p.target = null;
    } else {
      dx = (ddx / dist) * step;
      dy = (ddy / dist) * step;
    }
  }

  const want = Math.hypot(dx, dy);
  p.intent = want ? { x: dx / want, y: dy / want } : { x: 0, y: 0 };

  let moved = 0;
  if (dx || dy) {
    const bx = p.x;
    const by = p.y;
    moveWithCollision(world, p, dx, dy, PLAYER_RADIUS);
    moved = Math.hypot(p.x - bx, p.y - by);
    updateFacing(p, dx, dy);
    // Give up a click path if we are stuck against something.
    if (p.path.length && moved < Math.hypot(dx, dy) * 0.3) {
      p.stuck += dt;
      if (p.stuck > 0.35) { p.path = []; p.target = null; }
    } else {
      p.stuck = 0;
    }
  }

  p.moving = moved > 1e-4;
  p.running = p.moving && running;
  p.distance += moved;
  if (p.moving) p.anim += dt * (p.running ? 12 : 8);
  else p.anim = 0;
}

// -1 = idle, otherwise walk frame index.
export function playerAnimFrame(p) {
  return p.moving ? Math.floor(p.anim) % WALK_FRAMES : -1;
}
