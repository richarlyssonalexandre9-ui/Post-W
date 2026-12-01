// Canvas at the logical resolution, scaled up by an integer factor (letterboxed).

import { VIEW_W, VIEW_H } from '../config.js';

export function createScreen(canvas) {
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    const availW = window.innerWidth * dpr;
    const availH = window.innerHeight * dpr;
    let scale = Math.floor(Math.min(availW / VIEW_W, availH / VIEW_H));
    if (scale < 1) scale = Math.min(availW / VIEW_W, availH / VIEW_H);
    canvas.style.width = `${(VIEW_W * scale) / dpr}px`;
    canvas.style.height = `${(VIEW_H * scale) / dpr}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  // Client (CSS px) -> logical view px.
  function toView(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    return { x: ((clientX - r.left) * VIEW_W) / r.width, y: ((clientY - r.top) * VIEW_H) / r.height };
  }

  // Logical view px -> client (CSS px).
  function toClient(x, y) {
    const r = canvas.getBoundingClientRect();
    return { x: r.left + (x * r.width) / VIEW_W, y: r.top + (y * r.height) / VIEW_H };
  }

  return { canvas, ctx, toView, toClient };
}
