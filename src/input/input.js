// Input layer: turns raw keyboard / pointer events into actions.
// The rest of the game only asks about actions (see KEYS in config.js).
// Pointer Events are used for the mouse, so a tap on a phone already works as a click.

import { KEYS } from '../config.js';

const BLOCKED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F3']);

export function createInput(screen) {
  const down = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, inside: false, type: 'mouse', clicked: false, clickX: 0, clickY: 0 };

  window.addEventListener('keydown', (e) => {
    if (BLOCKED.has(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('blur', () => down.clear());

  const canvas = screen.canvas;
  canvas.addEventListener('pointermove', (e) => {
    const v = screen.toView(e.clientX, e.clientY);
    pointer.x = v.x;
    pointer.y = v.y;
    pointer.inside = true;
    pointer.type = e.pointerType || 'mouse';
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const v = screen.toView(e.clientX, e.clientY);
    pointer.x = v.x;
    pointer.y = v.y;
    pointer.clickX = v.x;
    pointer.clickY = v.y;
    pointer.type = e.pointerType || 'mouse';
    pointer.inside = pointer.type === 'mouse';
    pointer.clicked = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  const anyOf = (set, action) => KEYS[action].some((code) => set.has(code));

  return {
    pointer,
    held: (action) => anyOf(down, action),
    pressed: (action) => anyOf(pressed, action),
    anyKeyPressed: () => pressed.size > 0,
    // Screen-space direction: x right, y down (each -1..1).
    moveVector() {
      return {
        x: (anyOf(down, 'right') ? 1 : 0) - (anyOf(down, 'left') ? 1 : 0),
        y: (anyOf(down, 'down') ? 1 : 0) - (anyOf(down, 'up') ? 1 : 0),
      };
    },
    // Call after each update step: one-shot events are consumed once.
    endStep() {
      pressed.clear();
      pointer.clicked = false;
    },
  };
}
