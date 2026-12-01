// Draws the world: floor layer, overlays, then depth-sorted walls/objects/player.

import { VIEW_W, VIEW_H, BG_COLOR, PLAYER_RADIUS, PLAYER_HEIGHT, WALL_H } from '../config.js';
import { toScreen, toWorld } from './iso.js';
import { depthSort } from './depth.js';
import { renderFloorLayer } from '../art/floors.js';
import { wallSprite, quantizeWallHeight } from '../art/walls.js';
import { buildObjectSprite } from '../art/furniture.js';
import { characterFrame } from '../art/character.js';
import { diamond, blobShadow } from '../art/markers.js';
import { playerAnimFrame } from '../entities/player.js';
import { UI } from '../art/palette.js';
import { spriteHit } from '../art/raster.js';

const XRAY_ALPHA = 0.4;

export function createRenderer(ctx, world) {
  const floor = renderFloorLayer(world);
  for (const o of world.objects) o.sprite = buildObjectSprite(o);

  // Pre-build wall sprites for every height they can animate through.
  for (const wl of world.walls) {
    const heights = wl.occludes.size ? range(8, WALL_H, 2) : [WALL_H];
    for (const h of heights) wallSprite(wl.left, wl.right, wl.feature, h);
  }

  const hover = diamond(1, UI.marker, true, 0.35);
  const clickRings = [0.6, 0.45, 0.3].map((s) => diamond(s, UI.marker, true, 0.9));
  const shadow = blobShadow();

  // Camera bounds: the map's screen footprint (walls included).
  const bounds = { x0: -world.h * 16 - 8, x1: world.w * 16 + 8, y0: -WALL_H - 8, y1: (world.w + world.h) * 8 + 8 };
  const cam = { x: 0, y: 0 };

  function updateCamera(player, dt, instant = false) {
    const p = toScreen(player.x, player.y, 16);
    let tx = p.x - VIEW_W / 2;
    let ty = p.y - VIEW_H / 2;
    const bw = bounds.x1 - bounds.x0;
    const bh = bounds.y1 - bounds.y0;
    tx = bw <= VIEW_W ? (bounds.x0 + bounds.x1) / 2 - VIEW_W / 2 : clamp(tx, bounds.x0, bounds.x1 - VIEW_W);
    ty = bh <= VIEW_H ? (bounds.y0 + bounds.y1) / 2 - VIEW_H / 2 : clamp(ty, bounds.y0, bounds.y1 - VIEW_H);
    if (instant) { cam.x = tx; cam.y = ty; return; }
    const k = 1 - Math.exp(-dt * 6);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }

  let lastSorted = [];

  const camX = () => Math.round(cam.x);
  const camY = () => Math.round(cam.y);

  function viewToWorld(vx, vy) {
    return toWorld(vx + camX(), vy + camY());
  }

  function worldToView(x, y, z = 0) {
    const s = toScreen(x, y, z);
    return { x: s.x - camX(), y: s.y - camY() };
  }

  // underlay(ctx, camX, camY): optional extra drawing right after the floor (debug).
  function draw(game, dt, underlay = null) {
    const { player } = game;
    const cx = camX();
    const cy = camY();

    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.drawImage(floor.canvas, floor.left - cx, floor.top - cy);
    if (underlay) underlay(ctx, cx, cy);

    // Hovered tile (mouse only).
    if (game.mode === 'play' && game.hoverTile) {
      const s = toScreen(game.hoverTile.i + 0.5, game.hoverTile.j + 0.5);
      ctx.drawImage(hover.canvas, s.x + hover.left - cx, s.y + hover.top - cy);
    }

    // Click destination marker.
    if (game.marker && player.target) {
      const ring = clickRings[Math.min(clickRings.length - 1, Math.floor(game.marker.t * 8) % 3)];
      const s = toScreen(game.marker.x, game.marker.y);
      ctx.drawImage(ring.canvas, Math.round(s.x) + ring.left - cx, Math.round(s.y) + ring.top - cy);
    }

    // Player shadow.
    const ps = toScreen(player.x, player.y);
    const psx = Math.round(ps.x);
    const psy = Math.round(ps.y);
    ctx.drawImage(shadow.canvas, psx + shadow.left - cx, psy + shadow.top - cy);

    // Sortable items.
    const items = [];
    for (const wl of world.walls) {
      const s = wallSprite(wl.left, wl.right, wl.feature, quantizeWallHeight(wl.h));
      const ox = (wl.i - wl.j) * 16;
      const oy = (wl.i + wl.j) * 8;
      items.push({ x0: wl.i, y0: wl.j, x1: wl.i + 1, y1: wl.j + 1, z0: 0, z1: wl.h, sprite: s, img: s.canvas, dx: ox + s.left, dy: oy + s.top, w: s.w, h: s.h, ref: wl });
    }
    for (const o of world.objects) {
      const s = o.sprite;
      items.push({ x0: o.x0, y0: o.y0, x1: o.x1, y1: o.y1, z0: o.z0, z1: o.z1, sprite: s, img: s.canvas, dx: s.left, dy: s.top, w: s.w, h: s.h, ref: o });
    }
    const fr = characterFrame(player.facing, playerAnimFrame(player));
    const r = PLAYER_RADIUS;
    const pItem = {
      x0: player.x - r, y0: player.y - r, x1: player.x + r, y1: player.y + r, z0: 0, z1: PLAYER_HEIGHT,
      sprite: fr, img: fr.canvas, dx: psx + fr.left, dy: psy + fr.top, w: fr.w, h: fr.h, ref: null,
    };
    items.push(pItem);

    const visible = items.filter((it) => it.dx + it.w > cx && it.dx < cx + VIEW_W && it.dy + it.h > cy && it.dy < cy + VIEW_H);
    const sorted = depthSort(visible);

    // X-ray: tall things drawn over the player's body fade out.
    const pi = sorted.indexOf(pItem);
    const body = [[psx, psy - 6], [psx, psy - 16], [psx, psy - 26]];
    const fadeStep = Math.min(1, dt * 6);
    for (let k = 0; k < sorted.length; k++) {
      const it = sorted[k];
      if (!it.ref) continue;
      const covers = k > pi && it.z1 > 20 && body.some(([bx, by]) => spriteHit(it.sprite, bx - it.dx, by - it.dy));
      const target = covers ? XRAY_ALPHA : 1;
      it.ref.fade += (target - it.ref.fade) * fadeStep;
    }

    lastSorted = sorted;
    for (const it of sorted) {
      const a = it.ref ? it.ref.fade : 1;
      if (a < 0.99) ctx.globalAlpha = a;
      ctx.drawImage(it.img, it.dx - cx, it.dy - cy);
      if (a < 0.99) ctx.globalAlpha = 1;
    }
  }

  // What is drawn at view pixel (vx, vy), front to back: an object, a wall, or null
  // (floor). Faded (see-through) things and the player are skipped.
  function pick(vx, vy) {
    const sx = Math.floor(vx) + camX();
    const sy = Math.floor(vy) + camY();
    for (let k = lastSorted.length - 1; k >= 0; k--) {
      const it = lastSorted[k];
      if (!it.ref || it.ref.fade < 0.7) continue;
      if (!spriteHit(it.sprite, sx - it.dx, sy - it.dy)) continue;
      return it.ref.type ? { kind: 'object', object: it.ref } : { kind: 'wall', wall: it.ref };
    }
    return null;
  }

  return { cam, updateCamera, viewToWorld, worldToView, draw, pick };
}

function range(a, b, step) {
  const out = [];
  for (let v = a; v <= b; v += step) out.push(v);
  return out;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
