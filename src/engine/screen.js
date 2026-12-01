// The canvas uses real device pixels. `screen.scale` (S) is the integer number of device
// pixels per UI pixel, so the 480x270 UI is always crisp. The world is drawn with its own
// integer scale (the zoom, see renderer.js).

import { VIEW_W, VIEW_H } from '../config.js';

export function createScreen(canvas) {
  const ctx = canvas.getContext('2d');
  const screen = { canvas, ctx, scale: 1, toView, toClient, uiTransform };

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const availW = window.innerWidth * dpr;
    const availH = window.innerHeight * dpr;
    const s = Math.max(1, Math.floor(Math.min(availW / VIEW_W, availH / VIEW_H)));
    canvas.width = VIEW_W * s;
    canvas.height = VIEW_H * s;
    // If even 1x does not fit (tiny window), let CSS shrink it.
    const fit = Math.min(1, availW / canvas.width, availH / canvas.height);
    canvas.style.width = `${(canvas.width * fit) / dpr}px`;
    canvas.style.height = `${(canvas.height * fit) / dpr}px`;
    ctx.imageSmoothingEnabled = false;
    screen.scale = s;
  }
  window.addEventListener('resize', resize);
  resize();

  // Client (CSS px) -> UI px (0..VIEW_W, 0..VIEW_H).
  function toView(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) * VIEW_W) / r.width, y: ((clientY - r.top) * VIEW_H) / r.height };
  }

  // UI px -> client (CSS px).
  function toClient(x, y) {
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (x * r.width) / VIEW_W, y: r.top + (y * r.height) / VIEW_H };
  }

  // Draw in UI px from here on.
  function uiTransform() {
    ctx.setTransform(screen.scale, 0, 0, screen.scale, 0, 0);
  }

  return screen;
}
