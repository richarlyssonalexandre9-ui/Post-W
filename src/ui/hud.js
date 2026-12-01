// Title screen and on-screen hints.

import { VIEW_W, VIEW_H } from '../config.js';
import { drawText } from './font.js';
import { t } from '../core/i18n.js';
import { UI } from '../art/palette.js';
import { BUILD } from '../version.js';

export function drawTitle(ctx, game) {
  ctx.fillStyle = UI.overlay;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawText(ctx, t('title.name'), VIEW_W / 2, 74, { scale: 4, align: 'center', color: UI.text, outline: UI.outline });
  drawText(ctx, t('title.chapter'), VIEW_W / 2, 120, { align: 'center', color: UI.textDim, outline: UI.outline });
  if (Math.floor(game.time * 1.6) % 2 === 0) {
    drawText(ctx, t(game.touch ? 'title.start.touch' : 'title.start.mouse'), VIEW_W / 2, 176, { align: 'center', color: UI.text, outline: UI.outline });
  }
  if (game.touch && window.innerHeight > window.innerWidth) {
    drawText(ctx, t('title.rotate'), VIEW_W / 2, 206, { align: 'center', color: UI.textDim, outline: UI.outline });
  }
  drawText(ctx, t('title.build', { build: BUILD }), VIEW_W - 4, VIEW_H - 12, { align: 'right', color: UI.textFaint });
}

export function drawHint(ctx, game) {
  if (game.hintAlpha <= 0) return;
  ctx.globalAlpha = game.hintAlpha;
  drawText(ctx, t(game.touch ? 'hint.controls.touch' : 'hint.controls.mouse'), VIEW_W / 2, VIEW_H - 14, { align: 'center', color: UI.text, outline: UI.outline });
  ctx.globalAlpha = 1;
}
