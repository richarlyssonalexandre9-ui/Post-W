// Main menu (basic), drawn over the darkened house:
//   main:     New Game / Options
//   options:  Controls / Back
//   controls: (o) Keyboard & Mouse  ( ) Touch, the table of controls for the chosen
//             scheme, Back
// Keyboard: up/down (or left/right) choose, confirm selects, Esc goes back. Mouse: hover
// selects, click confirms. Touch: tap an option.

import { VIEW_W, VIEW_H } from '../config.js';
import { drawText, textWidth } from './font.js';
import { t } from '../core/i18n.js';
import { saveSettings } from '../core/settings.js';
import { UI } from '../art/palette.js';
import { BUILD } from '../version.js';

const ITEM_H = 20;
const ITEM_W = 200;
const ITEM_SCALE = 2;

// Item layout per screen (UI px). `radio` items are the control schemes.
const SCREENS = {
  main: () => column(['new_game', 'options'], 140),
  options: () => column(['controls', 'back'], 112),
  controls: () => [
    { id: 'keyboardMouse', kind: 'radio', x: 100, y: 40, w: 162, h: 20 },
    { id: 'touch', kind: 'radio', x: 278, y: 40, w: 102, h: 20 },
    ...column(['back'], 214),
  ],
};

function column(ids, top) {
  return ids.map((id, i) => ({ id, kind: 'text', x: (VIEW_W - ITEM_W) / 2, y: top + i * ITEM_H, w: ITEM_W, h: ITEM_H }));
}

// Rows of the controls table: action label, then what to press / tap.
const CONTROL_ROWS = {
  keyboardMouse: ['move', 'run', 'examine', 'close', 'stairs', 'zoom'],
  touch: ['move', 'run', 'examine', 'close', 'stairs', 'zoom', 'menus'],
};

export function createMenu() {
  return { screen: 'main', index: 0, lastPointer: null };
}

export function menuItems(menu) {
  return SCREENS[menu.screen]();
}

const hitItem = (items, x, y) => items.findIndex((it) => x >= it.x && x < it.x + it.w && y >= it.y && y < it.y + it.h);

function goTo(menu, screen, selectId) {
  menu.screen = screen;
  menu.index = Math.max(0, menuItems(menu).findIndex((it) => it.id === selectId));
}

function activate(menu, id, settings) {
  switch (id) {
    case 'options':
      goTo(menu, 'options', 'controls');
      return null;
    case 'controls':
      goTo(menu, 'controls', settings.controls);
      return null;
    case 'keyboardMouse':
    case 'touch':
      settings.controls = id;
      saveSettings(settings);
      return null;
    case 'back':
      if (menu.screen === 'controls') goTo(menu, 'options', 'controls');
      else goTo(menu, 'main', 'options');
      return null;
    default:
      return id; // 'new_game'
  }
}

// Returns the chosen action ('new_game') or null. Changes `settings` in place.
export function updateMenu(menu, input, settings) {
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
    if (i < 0) return null;
    menu.index = i;
    return activate(menu, items[i].id, settings);
  }
  const step = (input.pressed('down') || input.pressed('right') ? 1 : 0) - (input.pressed('up') || input.pressed('left') ? 1 : 0);
  if (step) menu.index = (menu.index + step + items.length) % items.length;
  if (input.pressed('pause') && menu.screen !== 'main') return activate(menu, 'back', settings);
  if (input.pressed('confirm')) return activate(menu, items[menu.index].id, settings);
  return null;
}

// --- Drawing -------------------------------------------------------------------------

function panel(ctx, x, y, w, h, border, fill = UI.panel) {
  ctx.fillStyle = UI.outline;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

function drawRadio(ctx, x, y, on, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y, 3, 1);
  ctx.fillRect(x + 2, y + 6, 3, 1);
  ctx.fillRect(x, y + 2, 1, 3);
  ctx.fillRect(x + 6, y + 2, 1, 3);
  ctx.fillRect(x + 1, y + 1, 1, 1);
  ctx.fillRect(x + 5, y + 1, 1, 1);
  ctx.fillRect(x + 1, y + 5, 1, 1);
  ctx.fillRect(x + 5, y + 5, 1, 1);
  if (on) ctx.fillRect(x + 2, y + 2, 3, 3);
}

function drawItems(ctx, menu, game) {
  menuItems(menu).forEach((it, i) => {
    const selected = i === menu.index && !game.touch;
    const label = t(`menu.${it.id}`);
    if (it.kind === 'radio') {
      const on = game.settings.controls === it.id;
      panel(ctx, it.x, it.y, it.w, it.h, on ? UI.accent : UI.textFaint, selected ? '#3a2f22' : UI.panel);
      drawRadio(ctx, it.x + 8, it.y + 7, on, on ? UI.accent : UI.textDim);
      drawText(ctx, label, it.x + 22, it.y + 6, { color: on ? UI.accent : UI.text });
      return;
    }
    const cy = it.y + 3;
    drawText(ctx, label, VIEW_W / 2, cy, { scale: ITEM_SCALE, align: 'center', color: selected ? UI.accent : UI.text, outline: UI.outline });
    if (selected) {
      // Small arrow to the left of the selected option.
      const ax = Math.round(VIEW_W / 2 - textWidth(label, ITEM_SCALE) / 2) - 12;
      ctx.fillStyle = UI.accent;
      for (let k = 0; k < 4; k++) ctx.fillRect(ax + k, cy + 3 + k, 1, 8 - 2 * k);
    }
  });
}

function drawMain(ctx, menu, game) {
  drawText(ctx, t('title.name'), VIEW_W / 2, 52, { scale: 4, align: 'center', color: UI.text, outline: UI.outline });
  drawText(ctx, t('title.chapter'), VIEW_W / 2, 96, { align: 'center', color: UI.textDim, outline: UI.outline });
  drawItems(ctx, menu, game);
  if (game.touch && window.innerHeight > window.innerWidth) {
    drawText(ctx, t('title.rotate'), VIEW_W / 2, 196, { align: 'center', color: UI.textDim, outline: UI.outline });
  }
}

function drawOptions(ctx, menu, game) {
  drawText(ctx, t('options.title'), VIEW_W / 2, 60, { scale: 2, align: 'center', color: UI.text, outline: UI.outline });
  drawItems(ctx, menu, game);
}

function drawControls(ctx, menu, game) {
  drawText(ctx, t('controls.title'), VIEW_W / 2, 12, { scale: 2, align: 'center', color: UI.text, outline: UI.outline });
  const scheme = game.settings.controls;
  const rows = CONTROL_ROWS[scheme];
  const x = 52;
  const y = 72;
  const rowH = 18;
  panel(ctx, x, y, VIEW_W - 104, rows.length * rowH + 8, UI.border);
  rows.forEach((row, i) => {
    const ry = y + 8 + i * rowH;
    drawText(ctx, t(`controls.${row}`), x + 10, ry, { color: UI.accent });
    drawText(ctx, t(`controls.${scheme}.${row}`), x + 96, ry, { color: UI.text });
  });
  drawItems(ctx, menu, game);
}

export function drawMenu(ctx, menu, game) {
  ctx.fillStyle = UI.overlay;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  if (menu.screen === 'controls') drawControls(ctx, menu, game);
  else if (menu.screen === 'options') drawOptions(ctx, menu, game);
  else drawMain(ctx, menu, game);
  const hint = t(game.touch ? 'menu.hint.touch' : 'menu.hint.keys');
  drawText(ctx, hint, VIEW_W / 2, VIEW_H - 14, { align: 'center', color: UI.textDim, outline: UI.outline });
  drawText(ctx, t('title.build', { build: BUILD }), VIEW_W - 4, VIEW_H - 12, { align: 'right', color: UI.textFaint });
}
