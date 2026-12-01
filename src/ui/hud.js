// On-screen hints and object labels.

import { VIEW_W, VIEW_H } from '../config.js';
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
