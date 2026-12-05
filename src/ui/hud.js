// On-screen hints and object labels.

import { VIEW_W, VIEW_H, STICK } from '../config.js';
import { drawText, textWidth } from './font.js';
import { t } from '../core/i18n.js';
import { UI } from '../art/palette.js';

export function drawHint(ctx, game) {
  if (game.hintAlpha <= 0) return;
  ctx.globalAlpha = game.hintAlpha;
  drawText(ctx, t(game.touch ? 'hint.controls.touch' : 'hint.controls.mouse'), VIEW_W / 2, VIEW_H - 14, { align: 'center', color: UI.text, outline: UI.outline });
  ctx.globalAlpha = 1;
}

// Name of the highlighted object, centered above (x, y) in UI px, kept on screen.
export function drawObjectLabel(ctx, text, x, y) {
  const w = textWidth(text);
  const lx = Math.max(4, Math.min(VIEW_W - 4 - w, Math.round(x - w / 2)));
  const ly = Math.max(4, Math.min(VIEW_H - 14, Math.round(y - 12)));
  drawText(ctx, text, lx, ly, { color: UI.text, outline: UI.outline });
}

// On-screen zoom buttons (touch control scheme: phones have no mouse wheel).
export const ZOOM_BUTTONS = [
  { id: 'zoomIn', label: '+', dir: 1, x: VIEW_W - 30, y: 6, w: 24, h: 24 },
  { id: 'zoomOut', label: '-', dir: -1, x: VIEW_W - 30, y: 34, w: 24, h: 24 },
];

export function zoomButtonAt(x, y) {
  return ZOOM_BUTTONS.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) || null;
}

// canIn / canOut: whether zooming further is possible (buttons dim at the limits).
export function drawZoomButtons(ctx, canIn, canOut) {
  for (const b of ZOOM_BUTTONS) {
    const active = b.dir > 0 ? canIn : canOut;
    ctx.fillStyle = UI.outline;
    ctx.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);
    ctx.fillStyle = active ? UI.border : UI.textFaint;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.fillStyle = UI.panel;
    ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    drawText(ctx, b.label, b.x + b.w / 2, b.y + 5, { scale: 2, align: 'center', color: active ? UI.text : UI.textFaint });
  }
}

// Filled pixel circle.
function disc(ctx, cx, cy, r) {
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy));
    ctx.fillRect(cx - w, cy + dy, 2 * w + 1, 1);
  }
}

// Left analog stick (touch scheme): translucent base and a knob that follows the thumb.
export function drawStick(ctx, joy) {
  const held = joy.pointerId !== null;
  ctx.globalAlpha = held ? 0.75 : 0.5;
  ctx.fillStyle = UI.border;
  disc(ctx, STICK.x, STICK.y, STICK.radius);
  ctx.fillStyle = UI.panel;
  disc(ctx, STICK.x, STICK.y, STICK.radius - 1);
  ctx.fillStyle = UI.textFaint;
  disc(ctx, STICK.x, STICK.y, 3);
  const kx = Math.round(STICK.x + joy.x * STICK.travel);
  const ky = Math.round(STICK.y + joy.y * STICK.travel);
  ctx.globalAlpha = held ? 0.95 : 0.7;
  ctx.fillStyle = UI.outline;
  disc(ctx, kx, ky + 1, STICK.knob);
  ctx.fillStyle = held ? UI.accent : UI.text;
  disc(ctx, kx, ky, STICK.knob);
  ctx.fillStyle = UI.panel;
  disc(ctx, kx, ky, STICK.knob - 2);
  ctx.globalAlpha = 1;
}

export const overStick = (x, y) => Math.hypot(x - STICK.x, y - STICK.y) <= STICK.grab;
