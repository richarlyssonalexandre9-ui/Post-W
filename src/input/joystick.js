// Left analog stick for the touch scheme: a fixed stick in the bottom-left corner.
//
// A pointer (finger, or mouse) that goes down near the stick is captured by it: its events
// stop here, so it never becomes a tap / click on the world. Other pointers keep working
// (walk with the stick, tap furniture with the other thumb). The direction goes into the
// input layer as `input.stick()`.

import { STICK } from '../config.js';

export function createJoystick(screen, input) {
  const joy = {
    enabled: false, // set every frame: play mode, touch scheme, no text box
    pointerId: null,
    x: 0, // knob offset, -1..1 (screen space)
    y: 0,
  };
  const canvas = screen.canvas;

  function setFrom(e) {
    const v = screen.toView(e.clientX, e.clientY);
    let dx = (v.x - STICK.x) / STICK.travel;
    let dy = (v.y - STICK.y) / STICK.travel;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    joy.x = dx;
    joy.y = dy;
    input.setStick(dx, dy);
  }

  function release() {
    if (joy.pointerId !== null && canvas.hasPointerCapture && canvas.hasPointerCapture(joy.pointerId)) {
      canvas.releasePointerCapture(joy.pointerId);
    }
    joy.pointerId = null;
    joy.x = 0;
    joy.y = 0;
    input.setStick(0, 0);
  }

  // Window capture phase: runs before the canvas listeners of the input layer.
  window.addEventListener('pointerdown', (e) => {
    if (!joy.enabled || joy.pointerId !== null || e.target !== canvas) return;
    const v = screen.toView(e.clientX, e.clientY);
    if (Math.hypot(v.x - STICK.x, v.y - STICK.y) > STICK.grab) return;
    e.preventDefault();
    e.stopPropagation();
    joy.pointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Without capture the stick still works while the finger stays on the canvas.
    }
    setFrom(e);
  }, { capture: true, passive: false });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joy.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    setFrom(e);
  }, { capture: true, passive: false });

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, (e) => {
      if (e.pointerId !== joy.pointerId) return;
      e.stopPropagation();
      release();
    }, { capture: true });
  }

  // Called every frame; letting go when the stick gets disabled (text box, menu...).
  joy.setEnabled = (on) => {
    joy.enabled = on;
    if (!on && joy.pointerId !== null) release();
  };

  return joy;
}
