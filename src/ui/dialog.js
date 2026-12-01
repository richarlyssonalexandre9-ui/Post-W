// Text box at the bottom of the screen (examine texts). Typewriter effect; confirm (E /
// Space / Enter / click / tap) shows the whole page, then goes to the next page or closes;
// Esc closes it.

import { VIEW_W, VIEW_H } from '../config.js';
import { drawText, textWidth, LINE_HEIGHT } from './font.js';
import { UI } from '../art/palette.js';

const BOX = { x: 40, y: VIEW_H - 64, w: VIEW_W - 80, h: 56 };
const PAD = 8;
const LINES_PER_PAGE = 3;
const CHARS_PER_SECOND = 60;

function wrap(text, maxW) {
  const lines = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (!line || textWidth(test) <= maxW) line = test;
      else {
        lines.push(line);
        line = word;
      }
    }
    lines.push(line);
  }
  return lines;
}

export function openDialog(title, text) {
  const lines = wrap(text, BOX.w - PAD * 2);
  const pages = [];
  for (let i = 0; i < lines.length; i += LINES_PER_PAGE) pages.push(lines.slice(i, i + LINES_PER_PAGE));
  return { title, pages, page: 0, shown: 0, time: 0 };
}

const pageLength = (d) => d.pages[d.page].reduce((n, line) => n + line.length, 0);

// Returns the dialog to keep showing, or null once it is closed.
export function updateDialog(d, input, dt) {
  d.time += dt;
  d.shown = Math.min(pageLength(d), d.shown + CHARS_PER_SECOND * dt);
  if (input.pressed('pause')) return null;
  if (!input.pressed('confirm') && !input.pointer.clicked) return d;
  if (d.shown < pageLength(d)) {
    d.shown = pageLength(d);
    return d;
  }
  if (d.page < d.pages.length - 1) {
    d.page += 1;
    d.shown = 0;
    return d;
  }
  return null;
}

export function drawDialog(ctx, d) {
  const { x, y, w, h } = BOX;
  ctx.fillStyle = UI.outline;
  ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = UI.border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = UI.panel;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);

  if (d.title) drawText(ctx, d.title, x + PAD, y + 5, { color: UI.accent });
  let left = Math.floor(d.shown);
  d.pages[d.page].forEach((line, i) => {
    drawText(ctx, line.slice(0, Math.max(0, left)), x + PAD, y + 18 + i * LINE_HEIGHT, { color: UI.text });
    left -= line.length;
  });

  // Blinking arrow when the page is complete.
  if (d.shown >= pageLength(d) && Math.floor(d.time * 2.5) % 2 === 0) {
    const ax = x + w - 13;
    const ay = y + h - 8;
    ctx.fillStyle = UI.accent;
    ctx.fillRect(ax, ay, 5, 1);
    ctx.fillRect(ax + 1, ay + 1, 3, 1);
    ctx.fillRect(ax + 2, ay + 2, 1, 1);
  }
}
