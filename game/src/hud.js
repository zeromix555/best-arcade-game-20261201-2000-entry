// hud.js — the arcade cabinet face: score at the top, lives in a corner, the
// wave number, the combo, banners, and the title / pause / game-over screens.
import { PALETTE, SCORING, VIEW } from './config.js';

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 12, size / 12);
  ctx.fillStyle = filled ? PALETTE.heart : 'rgba(255, 93, 115, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 9);
  ctx.bezierCurveTo(-12, -2, -8, -11, 0, -5);
  ctx.bezierCurveTo(8, -11, 12, -2, 0, 9);
  ctx.fill();
  ctx.restore();
}

function centerText(ctx, text, y, size, color, font = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${font} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, y);
}

export function drawHud(ctx, game) {
  // Top bar.
  ctx.fillStyle = 'rgba(5, 2, 18, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SCORE', 18, 16);
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(game.score).padStart(6, '0'), 18, 38);

  // Lives, top-left corner under the score.
  for (let i = 0; i < 3; i++) heart(ctx, 170 + i * 26, 34, 15, i < game.player.lives);

  // Combo, under the top bar.
  if (game.combo.count >= 2) {
    const mult = (1 + Math.min(game.combo.count - 1, 8) * SCORING.comboStep).toFixed(1);
    ctx.fillStyle = PALETTE.shard;
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${mult}`, VIEW.width / 2, 70);
    ctx.fillStyle = 'rgba(255, 122, 217, 0.35)';
    const w = 90 * Math.max(0, game.combo.timer / SCORING.comboWindow);
    ctx.fillRect(VIEW.width / 2 - 45, 80, w, 4);
  }

  // Wave, top-right.
  ctx.fillStyle = PALETTE.text;
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WAVE', VIEW.width - 18, 16);
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(Math.max(1, game.director.wave)), VIEW.width - 18, 38);

  // Wave banner.
  if (game.director.bannerTimer > 0) {
    const a = Math.min(1, game.director.bannerTimer);
    ctx.globalAlpha = a;
    centerText(ctx, game.director.bannerText, VIEW.height / 2 - 60, 46, PALETTE.banner);
    ctx.globalAlpha = 1;
  }

  // Floating score popups.
  ctx.textAlign = 'center';
  for (const pop of game.popups) {
    ctx.globalAlpha = Math.max(0, pop.life / 0.9);
    ctx.fillStyle = pop.color;
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;

  // Dash cooldown pip, bottom-left.
  const ready = game.player.dashCooldown <= 0;
  ctx.fillStyle = ready ? PALETTE.orb : 'rgba(125, 249, 255, 0.25)';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(ready ? 'DASH READY  [SHIFT]' : 'DASH …', 18, VIEW.height - 18);
  ctx.fillStyle = PALETTE.dim;
  ctx.textAlign = 'right';
  ctx.fillText(game.muted ? 'MUTED [M]' : 'SOUND ON [M]', VIEW.width - 18, VIEW.height - 18);
}

export function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(5, 2, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  centerText(ctx, 'LUMEN MOTH', VIEW.height / 2 - 130, 64, PALETTE.player);
  centerText(ctx, '— NEON HARVEST —', VIEW.height / 2 - 82, 22, PALETTE.orb);
  centerText(ctx, 'Gather the light. Dodge the void. Risk pays double.', VIEW.height / 2 - 40, 19, PALETTE.text);
  centerText(ctx, 'WASD / ARROWS move   ·   MOUSE aims   ·   CLICK / SPACE fires', VIEW.height / 2 + 6, 17, PALETTE.dim);
  centerText(ctx, 'SHIFT dash   ·   P pause   ·   M mute', VIEW.height / 2 + 32, 17, PALETTE.dim);
  centerText(ctx, 'Kills inside the red ring pay DOUBLE — chain kills for a combo', VIEW.height / 2 + 66, 16, PALETTE.shard);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS ENTER OR CLICK TO START', VIEW.height / 2 + 118, 22, PALETTE.banner);
  if (game.best > 0) centerText(ctx, `BEST  ${String(game.best).padStart(6, '0')}`, VIEW.height / 2 + 158, 17, PALETTE.dim);
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 2, 18, 0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  centerText(ctx, 'PAUSED', VIEW.height / 2 - 20, 48, PALETTE.text);
  centerText(ctx, 'P to resume   ·   R to restart', VIEW.height / 2 + 30, 18, PALETTE.dim);
}

export function drawGameOver(ctx, game) {
  ctx.fillStyle = 'rgba(5, 2, 18, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  centerText(ctx, 'GAME OVER', VIEW.height / 2 - 110, 56, PALETTE.danger);
  centerText(ctx, 'The void takes the light… this time.', VIEW.height / 2 - 62, 18, PALETTE.dim);
  centerText(ctx, 'FINAL SCORE', VIEW.height / 2 - 10, 18, PALETTE.text);
  centerText(ctx, String(game.score).padStart(6, '0'), VIEW.height / 2 + 32, 48, PALETTE.player);
  centerText(ctx, `WAVE ${game.director.wave}  ·  BEST ${String(Math.max(game.best, game.score)).padStart(6, '0')}`, VIEW.height / 2 + 78, 17, PALETTE.dim);
  const blink = Math.floor(game.time * 2) % 2 === 0;
  if (blink) centerText(ctx, 'PRESS R FOR AN INSTANT REMATCH', VIEW.height / 2 + 124, 20, PALETTE.banner);
}
