// Main menu (basic): "New Game" and "Controls", drawn over the darkened house.
// Keyboard: up/down choose, confirm selects, Esc goes back. Mouse: hover selects, click
// confirms. Touch: tap an option.

import { VIEW_W, VIEW_H } from '../config.js';
import { drawText, textWidth } from './font.js';
import { t } from '../core/i18n.js';
import { UI } from '../art/palette.js';
import { BUILD } from '../version.js';

const SCREENS = {
  main: { items: ['new_game', 'controls'], top: 140 },
  controls: { items: ['back'], top: 222 },
};
const ITEM_H = 20;
const ITEM_W = 200;
const ITEM_SCALE = 2;

// Rows of the controls screen: [action, keys] string keys.
const CONTROLS = [
  ['controls.move', 'controls.move.keys'],
  ['controls.run', 'controls.run.keys'],
  ['controls.examine', 'controls.examine.keys'],
  ['controls.close', 'controls.close.keys'],
  ['controls.stairs', 'controls.stairs.keys'],
  ['controls.zoom', 'controls.zoom.keys'],
  ['controls.phone', 'controls.phone.keys'],
];

export function createMenu() {
  return { screen: 'main', index: 0, time: 0, lastPointer: null };
}

// Screen rectangles of the current screen's items, in UI px.
export function menuItems(menu) {
  const s = SCREENS[menu.screen];
  return s.items.map((id, i) => ({
    id,
    x: (VIEW_W - ITEM_W) / 2,
    y: s.top + i * ITEM_H,
    w: ITEM_W,
    h: ITEM_H,
  }));
}

const hitItem = (items, x, y) => items.findIndex((it) => x >= it.x && x < it.x + it.w && y >= it.y && y < it.y + it.h);

function activate(menu, id) {
  if (id === 'controls') {
    menu.screen = 'controls';
    menu.index = 0;
    return null;
  }
  if (id === 'back') {
    menu.screen = 'main';
    menu.index = SCREENS.main.items.indexOf('controls');
    return null;
  }
  return id; // 'new_game'
}

// Returns the chosen action ('new_game') or null.
export function updateMenu(menu, input) {
  const items = menuItems(menu);
  const p = input.pointer;

  // Mouse hover selects (only when the mouse actually moved, so it does not fight the keys).
  const moved = !menu.lastPointer || menu.lastPointer.x !== p.x || menu.lastPointer.y !== p.y;
  menu.lastPointer = { x: p.x, y: p.y };
  if (moved && p.inside && p.type === 'mouse') {
    const i = hitItem(items, p.x, p.y);
    if (i >= 0) menu.index = i;
  }

  if (p.clicked) {
    const i = hitItem(items, p.clickX, p.clickY);
    if (i >= 0) {
      menu.index = i;
      return activate(menu, items[i].id);
    }
    return null;
  }
  if (input.pressed('up')) menu.index = (menu.index + items.length - 1) % items.length;
  if (input.pressed('down')) menu.index = (menu.index + 1) % items.length;
  if (input.pressed('pause') && menu.screen !== 'main') return activate(menu, 'back');
  if (input.pressed('confirm')) return activate(menu, items[menu.index].id);
  return null;
}

function drawItems(ctx, menu, touch) {
  menuItems(menu).forEach((it, i) => {
    const selected = i === menu.index && !touch;
    const label = t(`menu.${it.id}`);
    const cy = it.y + 3;
    drawText(ctx, label, VIEW_W / 2, cy, { scale: ITEM_SCALE, align: 'center', color: selected ? UI.accent : UI.text, outline: UI.outline });
    if (selected) {
      // Small arrow to the left of the selected option.
      const ax = Math.round(VIEW_W / 2 - textWidth(label, ITEM_SCALE) / 2) - 12;
      const ay = cy + 3;
      ctx.fillStyle = UI.accent;
      for (let k = 0; k < 4; k++) ctx.fillRect(ax + k, ay + k, 1, 8 - 2 * k);
    }
  });
}

function drawMain(ctx, menu, game) {
  drawText(ctx, t('title.name'), VIEW_W / 2, 52, { scale: 4, align: 'center', color: UI.text, outline: UI.outline });
  drawText(ctx, t('title.chapter'), VIEW_W / 2, 96, { align: 'center', color: UI.textDim, outline: UI.outline });
  drawItems(ctx, menu, game.touch);
  if (game.touch && window.innerHeight > window.innerWidth) {
    drawText(ctx, t('title.rotate'), VIEW_W / 2, 196, { align: 'center', color: UI.textDim, outline: UI.outline });
  }
}

function drawControls(ctx, menu, game) {
  drawText(ctx, t('controls.title'), VIEW_W / 2, 22, { scale: 2, align: 'center', color: UI.text, outline: UI.outline });
  const x = 52;
  const y = 52;
  const w = VIEW_W - 104;
  const rowH = 20;
  const h = CONTROLS.length * rowH + 10;
  ctx.fillStyle = UI.outline;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = UI.border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  CONTROLS.forEach(([action, keys], i) => {
    const ry = y + 9 + i * rowH;
    drawText(ctx, t(action), x + 10, ry, { color: UI.accent });
    drawText(ctx, t(keys), x + 96, ry, { color: UI.text });
  });
  drawItems(ctx, menu, game.touch);
}

export function drawMenu(ctx, menu, game) {
  ctx.fillStyle = UI.overlay;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (menu.screen === 'controls') drawControls(ctx, menu, game);
  else drawMain(ctx, menu, game);
  const hint = t(game.touch ? 'menu.hint.touch' : 'menu.hint.keys');
  drawText(ctx, hint, VIEW_W / 2, VIEW_H - 14, { align: 'center', color: UI.textDim, outline: UI.outline });
  drawText(ctx, t('title.build', { build: BUILD }), VIEW_W - 4, VIEW_H - 12, { align: 'right', color: UI.textFaint });
}
