// Character creator: portrait on the left, tabs and fields on the right, buttons below.
//
// Keyboard: W/S choose a row (tabs, fields, buttons), A/D change it, Tab / Shift+Tab next /
// previous tab, Enter acts (types the name, changes a field, presses a button), Esc goes
// back. Mouse / touch: tap a tab, tap the left or right half of a field to change it, tap
// the name to type it (a hidden text input brings up the phone keyboard).

import { VIEW_W, VIEW_H } from '../config.js';
import { drawText, textWidth } from './font.js';
import { t } from '../core/i18n.js';
import { UI } from '../art/palette.js';
import { CATEGORIES, FIELDS, defaultAppearance, randomAppearance, stepField } from '../data/appearance.js';
import { renderPortrait, PORTRAIT_W, PORTRAIT_H } from '../art/portrait/index.js';
import { characterFrame, setCharacterAppearance, WALK_FRAMES } from '../art/character.js';
import { blobShadow } from '../art/markers.js';
import { FACINGS } from '../engine/iso.js';

const P = { x: 20, y: 30, scale: 1 }; // portrait position
const PANEL = { x: 180, w: 232 };
const TAB = { y: 30, w: 55, h: 14, gap: 2, cols: 5 };
const FIELD = { y: 84, h: 16 };
const BUTTONS = [
  { id: 'back', x: 180, w: 72 },
  { id: 'randomize', x: 262, w: 104 },
  { id: 'start', x: 394, w: 72 },
];
const PREVIEW = { x: 420, y: 84, w: 46, h: 144, scale: 1, turn: 1.1 }; // in-game sprite
const BUTTON_Y = 232;
const BUTTON_H = 16;
const NAME_CHARS = /[^A-Za-z0-9 '.-]/g;

export function createCreator() {
  const c = {
    a: defaultAppearance('male'),
    tab: 0,
    row: 1, // 0 = tabs, 1..n = fields, n+1 = buttons
    button: 2,
    editing: false,
    portrait: null,
    dirty: true,
    message: null,
    time: 0,
    lastPointer: null,
    input: makeNameInput(),
  };
  c.input.addEventListener('input', () => {
    const clean = c.input.value.replace(NAME_CHARS, '').slice(0, FIELDS.name.max);
    if (clean !== c.input.value) c.input.value = clean;
    c.a.name = clean;
    c.message = null;
  });
  c.input.addEventListener('focus', () => { c.editing = true; });
  c.input.addEventListener('blur', () => {
    c.editing = false;
    c.a.name = c.a.name.trim();
    c.input.value = c.a.name;
  });
  return c;
}

function makeNameInput() {
  const el = document.createElement('input');
  el.type = 'text';
  el.maxLength = FIELDS.name.max;
  el.autocomplete = 'off';
  el.spellcheck = false;
  el.setAttribute('autocapitalize', 'words');
  el.setAttribute('aria-label', 'Name');
  // Invisible but focusable; 16px avoids the zoom-on-focus of mobile browsers.
  el.style.cssText = 'position:fixed;left:50%;top:0;width:1px;height:1px;opacity:0;border:0;padding:0;font-size:16px;';
  document.body.appendChild(el);
  return el;
}

export function resetCreator(c) {
  c.a = defaultAppearance('male');
  c.tab = 0;
  c.row = 1;
  c.button = 2;
  c.message = null;
  c.dirty = true;
  c.input.value = '';
}

const fieldsOf = (c) => CATEGORIES[c.tab].fields;
const rowCount = (c) => fieldsOf(c).length + 2;
const isButtonsRow = (c, row = c.row) => row === rowCount(c) - 1;

function tabRect(i) {
  const col = i % TAB.cols;
  const r = Math.floor(i / TAB.cols);
  return { x: PANEL.x + col * (TAB.w + TAB.gap), y: TAB.y + r * (TAB.h + 2), w: TAB.w, h: TAB.h };
}
const fieldRect = (i) => ({ x: PANEL.x, y: FIELD.y + i * FIELD.h, w: PANEL.w, h: FIELD.h - 2 });
const valueArea = (r) => ({ x0: r.x + 112, x1: r.x + r.w - 4 });
const buttonRect = (b) => ({ x: b.x, y: BUTTON_Y, w: b.w, h: BUTTON_H });
const hit = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

function startEditing(c) {
  c.input.value = c.a.name;
  c.input.focus();
  try {
    c.input.setSelectionRange(c.a.name.length, c.a.name.length);
  } catch {
    // Some browsers do not allow selection on hidden inputs; typing still works.
  }
}

// Screen rectangles (UI px) of a tab, field or button, for tests: kind = 'tab' | 'field' | 'button'.
export function creatorRect(c, kind, id) {
  if (kind === 'tab') return tabRect(CATEGORIES.findIndex((cat) => cat.id === id));
  if (kind === 'field') return fieldRect(fieldsOf(c).indexOf(id));
  return buttonRect(BUTTONS.find((b) => b.id === id));
}

// Called straight from the pointer event (phones only open the keyboard inside a tap).
export function creatorPointerUp(c, x, y) {
  const i = fieldsOf(c).indexOf('name');
  if (i >= 0 && hit(fieldRect(i), x, y)) startEditing(c);
  else if (c.editing) c.input.blur();
}

function changeField(c, key, dir) {
  if (FIELDS[key].type === 'text') return;
  stepField(c.a, key, dir);
  c.dirty = true;
}

function pressButton(c, id) {
  if (id === 'randomize') {
    c.a = randomAppearance(c.a);
    c.dirty = true;
    return null;
  }
  if (id === 'start' && !c.a.name.trim()) {
    c.message = t('creator.error.name');
    c.tab = 0;
    c.row = 1 + fieldsOf(c).indexOf('name');
    return null;
  }
  return id; // 'back' | 'start'
}

// Returns 'back', 'start' or null.
export function updateCreator(c, input, dt) {
  c.time += dt;
  if (c.dirty) {
    c.portrait = renderPortrait(c.a);
    setCharacterAppearance(c.a);
    c.dirty = false;
  }
  const fields = fieldsOf(c);
  const p = input.pointer;

  // Mouse hover selects a field row.
  const moved = !c.lastPointer || c.lastPointer.x !== p.x || c.lastPointer.y !== p.y;
  c.lastPointer = { x: p.x, y: p.y };
  if (moved && p.inside && p.type === 'mouse') {
    fields.forEach((_, i) => { if (hit(fieldRect(i), p.x, p.y)) c.row = i + 1; });
  }

  if (p.clicked) {
    const { clickX: x, clickY: y } = p;
    for (let i = 0; i < CATEGORIES.length; i++) {
      if (hit(tabRect(i), x, y)) {
        c.tab = i;
        c.row = 0;
        return null;
      }
    }
    for (let i = 0; i < fields.length; i++) {
      const r = fieldRect(i);
      if (!hit(r, x, y)) continue;
      c.row = i + 1;
      const v = valueArea(r);
      if (x >= v.x0) changeField(c, fields[i], x < (v.x0 + v.x1) / 2 ? -1 : 1);
      return null;
    }
    for (const [i, b] of BUTTONS.entries()) {
      if (hit(buttonRect(b), x, y)) {
        c.button = i;
        c.row = rowCount(c) - 1;
        return pressButton(c, b.id);
      }
    }
    return null;
  }

  if (c.editing) return null;

  const tabStep = (dir) => {
    c.tab = (c.tab + dir + CATEGORIES.length) % CATEGORIES.length;
    c.row = Math.min(c.row, rowCount(c) - 1);
  };
  if (input.pressed('tab')) tabStep(input.held('run') ? -1 : 1);
  if (input.pressed('up')) c.row = (c.row + rowCount(c) - 1) % rowCount(c);
  if (input.pressed('down')) c.row = (c.row + 1) % rowCount(c);
  const dir = (input.pressed('right') ? 1 : 0) - (input.pressed('left') ? 1 : 0);
  const current = fieldsOf(c); // the tab may have just changed
  if (dir) {
    if (c.row === 0) tabStep(dir);
    else if (isButtonsRow(c)) c.button = (c.button + dir + BUTTONS.length) % BUTTONS.length;
    else changeField(c, current[c.row - 1], dir);
  }
  if (input.pressed('pause')) return 'back';
  if (input.pressed('confirm')) {
    if (c.row === 0) c.row = 1;
    else if (isButtonsRow(c)) return pressButton(c, BUTTONS[c.button].id);
    else if (current[c.row - 1] === 'name') startEditing(c);
    else changeField(c, current[c.row - 1], 1);
  }
  return null;
}

// --- Drawing -------------------------------------------------------------------------

function frame(ctx, x, y, w, h, border, fill) {
  ctx.fillStyle = UI.outline;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
}

function drawArrow(ctx, x, y, dir, color) {
  ctx.fillStyle = color;
  for (let k = 0; k < 4; k++) {
    const cx = dir > 0 ? x + k : x + 3 - k;
    ctx.fillRect(cx, y + k, 1, 7 - 2 * k);
  }
}

function fieldValue(c, key) {
  if (key !== 'name') return t(`creator.opt.${c.a[key]}`);
  if (c.editing) return c.a.name + (Math.floor(c.time * 2) % 2 ? '_' : ' ');
  return c.a.name || t(c.touch ? 'creator.name.tap' : 'creator.name.type');
}

// The in-game sprite with the current look, walking in place and turning around.
let shadow = null;
function drawPreview(ctx, c) {
  const { x, y, w, h, scale: k, turn } = PREVIEW;
  frame(ctx, x, y, w, h, UI.textFaint, UI.panel);
  shadow ||= blobShadow();
  const fx = x + w / 2;
  const fy = y + h / 2 + 36; // feet
  const draw = (s) => ctx.drawImage(s.canvas, fx + s.left * k, fy + s.top * k, s.w * k, s.h * k);
  draw(shadow);
  const facing = FACINGS[Math.floor(c.time / turn) % FACINGS.length];
  draw(characterFrame(facing, 'walk', Math.floor(c.time * 9) % WALK_FRAMES));
}

export function drawCreator(ctx, c, game) {
  c.touch = game.touch;
  ctx.fillStyle = UI.panel;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText(ctx, t('creator.title'), VIEW_W / 2, 7, { scale: 2, align: 'center', color: UI.text, outline: UI.outline });

  // Portrait and name.
  const pw = PORTRAIT_W * P.scale;
  const ph = PORTRAIT_H * P.scale;
  frame(ctx, P.x - 2, P.y - 2, pw + 4, ph + 4, UI.border, UI.panel);
  if (c.portrait) ctx.drawImage(c.portrait, P.x, P.y, pw, ph);
  const shown = c.a.name.trim() || '...';
  drawText(ctx, shown, P.x + pw / 2, P.y + ph + 5, { align: 'center', color: UI.accent });

  // Tabs.
  CATEGORIES.forEach((cat, i) => {
    const r = tabRect(i);
    const active = i === c.tab;
    const focused = active && c.row === 0 && !game.touch;
    frame(ctx, r.x, r.y, r.w, r.h, active ? UI.accent : UI.textFaint, focused ? '#3a2f22' : UI.panel);
    drawText(ctx, t(`creator.tab.${cat.id}`), r.x + r.w / 2, r.y + 3, { align: 'center', color: active ? UI.accent : UI.textDim });
  });

  // Fields of the current tab.
  fieldsOf(c).forEach((key, i) => {
    const r = fieldRect(i);
    const selected = c.row === i + 1;
    if (selected) {
      ctx.fillStyle = '#2a2433';
      ctx.fillRect(r.x, r.y, r.w, r.h);
    }
    drawText(ctx, t(`creator.field.${key}`), r.x + 6, r.y + 3, { color: selected ? UI.accent : UI.textDim });
    const v = valueArea(r);
    const text = fieldValue(c, key);
    const mid = (v.x0 + v.x1) / 2;
    const empty = key === 'name' && !c.a.name && !c.editing;
    drawText(ctx, text, mid, r.y + 3, { align: 'center', color: empty ? UI.textFaint : UI.text });
    if (key !== 'name') {
      const col = selected ? UI.accent : UI.textFaint;
      drawArrow(ctx, v.x0, r.y + 3, -1, col);
      drawArrow(ctx, v.x1 - 4, r.y + 3, 1, col);
    } else if (!c.editing) {
      // Underline: this field takes text.
      ctx.fillStyle = selected ? UI.accent : UI.textFaint;
      ctx.fillRect(Math.round(mid - textWidth(text) / 2), r.y + 12, textWidth(text), 1);
    }
  });

  drawPreview(ctx, c);

  if (c.message) {
    const y = FIELD.y + fieldsOf(c).length * FIELD.h + 4;
    drawText(ctx, c.message, PANEL.x + 6, y, { color: '#e06a5a' });
  }

  // Buttons.
  BUTTONS.forEach((b, i) => {
    const r = buttonRect(b);
    const focused = isButtonsRow(c) && c.button === i && !game.touch;
    const primary = b.id === 'start';
    frame(ctx, r.x, r.y, r.w, r.h, focused ? UI.accent : primary ? UI.border : UI.textFaint, focused ? '#3a2f22' : UI.panel);
    drawText(ctx, t(`creator.button.${b.id}`), r.x + r.w / 2, r.y + 4, { align: 'center', color: focused || primary ? UI.accent : UI.text });
  });

  drawText(ctx, t(game.touch ? 'creator.hint.touch' : 'creator.hint.keys'), VIEW_W / 2, VIEW_H - 11, { align: 'center', color: UI.textDim });
}
