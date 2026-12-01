// render.js — everything drawn in the world: the nebula field, the moth, the
// void insects, bolts, light and sparks. The HUD lives in hud.js.
import { PALETTE, VIEW } from './config.js';

function drawBackground(ctx, time, stars) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, PALETTE.bgTop);
  g.addColorStop(1, PALETTE.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Slow nebula blobs.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (const neb of [
    { x: 200, y: 140, r: 180, c: PALETTE.nebulaA },
    { x: 760, y: 420, r: 220, c: PALETTE.nebulaB },
    { x: 520, y: 560, r: 150, c: PALETTE.nebulaA },
  ]) {
    const rg = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    rg.addColorStop(0, neb.c);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }
  ctx.restore();

  // Twinkling starfield.
  for (const s of stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * s.twinkle + s.phase));
    ctx.globalAlpha = tw * s.alpha;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x, s.y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // Faint grid so motion reads at a glance.
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, VIEW.height);
  }
  for (let y = 0; y <= VIEW.height; y += 80) {
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
  }
  ctx.stroke();
}

function drawMoth(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(p.angle);
  // Glow.
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255, 217, 77, 0.55)');
  glow.addColorStop(1, 'rgba(255, 217, 77, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  // Wings: two flapping ellipses.
  const flap = Math.sin(time * 22) * 0.35;
  ctx.fillStyle = '#ffe98a';
  ctx.beginPath();
  ctx.ellipse(-4, -13, 13, 7 + flap * 6, -0.5 - flap, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, 13, 13, 7 + flap * 6, 0.5 + flap, 0, Math.PI * 2);
  ctx.fill();
  // Body and head.
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff6c9';
  ctx.beginPath();
  ctx.arc(11, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  // Antennae.
  ctx.strokeStyle = PALETTE.playerGlow;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(13, -2);
  ctx.quadraticCurveTo(20, -8, 24, -6);
  ctx.moveTo(13, 2);
  ctx.quadraticCurveTo(20, 8, 24, 6);
  ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const color =
    e.kind === 'wasp'
      ? PALETTE.wasp
      : e.kind === 'drifter'
        ? PALETTE.drifter
        : e.kind === 'splitter'
          ? PALETTE.splitter
          : e.kind === 'splitterChild'
            ? PALETTE.splitter
            : PALETTE.stinger;
  if (e.flash > 0) ctx.globalAlpha = 0.6 + 0.4 * Math.sin(time * 40);
  if (e.kind === 'wasp') {
    ctx.rotate(e.angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1650';
    ctx.fillRect(-4, -10, 3, 20);
    ctx.fillRect(3, -10, 3, 20);
    ctx.fillStyle = '#ff5d5d';
    ctx.beginPath();
    ctx.arc(12, -4, 2.5, 0, Math.PI * 2);
    ctx.arc(12, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'drifter') {
    const pulse = 1 + Math.sin(time * 3 + e.phase) * 0.12;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? 15 : 8;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0b0620';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'splitter' || e.kind === 'splitterChild') {
    ctx.rotate(time * 1.5 + e.phase);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.lineTo(Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Stinger: a dart with a telegraphed glow while it winds up.
    ctx.rotate(e.angle);
    if (e.lungeTimer > 0 && e.lungeTimer < 0.5) {
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = 'rgba(255, 93, 93, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawBolt(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy, b.vx));
  ctx.fillStyle = PALETTE.bolt;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(3, 0, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  const bob = Math.sin(time * 4 + p.phase) * 3;
  ctx.save();
  ctx.translate(p.x, p.y + bob);
  if (p.kind === 'orb') {
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
    glow.addColorStop(0, 'rgba(125, 249, 255, 0.7)');
    glow.addColorStop(1, 'rgba(125, 249, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.orb;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === 'shard') {
    ctx.rotate(time * 2 + p.phase);
    ctx.fillStyle = PALETTE.shard;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const beat = 1 + Math.sin(time * 6) * 0.12;
    ctx.scale(beat, beat);
    ctx.fillStyle = PALETTE.heart;
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.bezierCurveTo(-12, -2, -8, -11, 0, -5);
    ctx.bezierCurveTo(8, -11, 12, -2, 0, 9);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDangerRing(ctx, player) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 93, 93, 0.18)';
  ctx.setLineDash([6, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function renderWorld(ctx, game, time) {
  drawBackground(ctx, time, game.stars);
  for (const p of game.pickups) drawPickup(ctx, p, time);
  if (game.state === 'playing' && game.player.alive) drawDangerRing(ctx, game.player);
  for (const b of game.bolts) drawBolt(ctx, b);
  for (const e of game.enemies) drawEnemy(ctx, e, time);
  if (game.player.alive && game.state !== 'title') drawMoth(ctx, game.player, time);
  drawParticles(ctx, game.particles);
}
