// Input layer: turns raw keyboard / pointer events into actions.
// The rest of the game only asks about actions (see KEYS in config.js).
// Pointer Events are used for the mouse, so a tap on a phone already works as a click.

import { KEYS } from '../config.js';

const BLOCKED = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'F3', 'Tab']);
// While a text field (the name in the character creator) has focus, keys type into it;
// only these leave the field (and still reach the game).
const LEAVE_TEXT = new Set(['Enter', 'NumpadEnter', 'Escape', 'Tab', 'ArrowUp', 'ArrowDown']);

const typing = () => {
  const el = document.activeElement;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA');
};

export function createInput(screen) {
  const down = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, inside: false, type: 'mouse', clicked: false, clickX: 0, clickY: 0 };
  const stick = { x: 0, y: 0, mag: 0 }; // left analog stick, screen space (set by joystick.js)
  let wheel = 0; // accumulated wheel delta (trackpads send many small deltas)
  let zoomSteps = 0; // +1 = zoom in, -1 = zoom out, consumed by the next update step

  window.addEventListener('keydown', (e) => {
    if (typing()) {
      if (!LEAVE_TEXT.has(e.code)) return;
      e.preventDefault();
      document.activeElement.blur();
      // Enter / Esc only close the field; Tab and up/down also act in the game.
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Escape') return;
    }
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
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 400 : 1; // lines / pages -> px
    const delta = e.deltaY * unit;
    if (Math.abs(delta) >= 50) {
      // A mouse wheel notch: exactly one step.
      zoomSteps += delta < 0 ? 1 : -1;
      wheel = 0;
      return;
    }
    // Trackpads send many small deltas: add them up.
    wheel += delta;
    if (Math.abs(wheel) >= 80) {
      zoomSteps += wheel < 0 ? 1 : -1;
      wheel = 0;
    }
  }, { passive: false });

  const anyOf = (set, action) => KEYS[action].some((code) => set.has(code));

  return {
    pointer,
    held: (action) => anyOf(down, action),
    pressed: (action) => anyOf(pressed, action),
    anyKeyPressed: () => pressed.size > 0,
    zoomSteps: () => zoomSteps,
    // Analog direction from the touch stick: x right, y down, magnitude 0..1.
    stick: () => stick,
    setStick(x, y) {
      stick.x = x;
      stick.y = y;
      stick.mag = Math.min(1, Math.hypot(x, y));
    },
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
      zoomSteps = 0;
    },
  };
}
