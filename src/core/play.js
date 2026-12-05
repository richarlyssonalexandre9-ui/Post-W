// Gameplay ("play" mode): clicks and taps, examining objects, stairs, zoom, hover
// highlights, and the in-game UI on top of the world.

import { zoomMin, zoomMax } from '../config.js';
import { t } from './i18n.js';
import { updatePlayer, walkTo } from '../entities/player.js';
import { stairsAt, stairsEntry, checkStairs } from '../systems/stairs.js';
import { isInteractive, inReach, nearestInteractive, faceObject, approachPoint, objectName, objectText } from '../systems/interaction.js';
import { drawHint, drawObjectLabel, zoomButtonAt, drawZoomButtons, drawStick, overStick } from '../ui/hud.js';
import { openDialog, updateDialog, drawDialog } from '../ui/dialog.js';
import { drawDebugText } from '../ui/debug.js';

const ARRIVE_REACH = 0.75; // how close a click-to-examine walk must end to the object

// deps: game, player, input, screen, view, joystick, debugAllowed,
// enterFloor(map, x, y, facing), fadeThrough(onMid).
export function createPlayMode({ game, player, input, screen, view, joystick, debugAllowed, enterFloor, fadeThrough }) {
  // --- Zoom ----------------------------------------------------------------------------

  let lastS = screen.scale;

  const zoomLimits = () => ({ min: zoomMin(screen.scale), max: zoomMax(screen.scale) });

  function setZoom(k) {
    const { min, max } = zoomLimits();
    const nk = Math.max(min, Math.min(max, k));
    if (nk === view.k) return;
    game.renderer.zoomChanged(view.k, nk);
    view.k = nk;
  }

  function updateZoom() {
    // Window resized: keep the same zoom factor.
    if (screen.scale !== lastS) {
      view.k = Math.max(zoomMin(screen.scale), Math.min(zoomMax(screen.scale), Math.round((view.k / lastS) * screen.scale)));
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

    // Touch scheme: the on-screen zoom buttons come first.
    const zb = game.touch ? zoomButtonAt(vx, vy) : null;
    if (zb) {
      setZoom(view.k + zb.dir);
      return;
    }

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
    if (debugAllowed && input.pressed('debug')) game.debug = !game.debug;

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
    const overButton = game.touch && (zoomButtonAt(input.pointer.x, input.pointer.y) || overStick(input.pointer.x, input.pointer.y));
    if (playing && !overButton && input.pointer.inside && input.pointer.type === 'mouse') {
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

  function drawUI(ctx, fps) {
    const h = game.highlight;
    if (h) {
      const v = game.renderer.worldToView((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, h.z1);
      const name = objectName(h);
      drawObjectLabel(ctx, h === game.hoverObject ? name : t('hint.examine', { name }), v.x, v.y);
    }
    if (game.dialog) drawDialog(ctx, game.dialog);
    else {
      drawHint(ctx, game);
      if (game.touch) {
        const { min, max } = zoomLimits();
        drawZoomButtons(ctx, view.k < max, view.k > min);
        drawStick(ctx, joystick);
      }
    }
    if (game.debug) drawDebugText(ctx, game, fps);
  }

  return { updatePlay, updateZoom, updateHover, drawUI };
}
