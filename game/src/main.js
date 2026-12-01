// main.js — the game loop, the state machine and the rules: move, fire, dash,
// collide, score, combo, die, restart. Everything else is a module it calls.
import { KEYS, PALETTE, PLAYER, SCORING, VIEW } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { burst, dist2, dropFor, makeBolt, makeEnemy, makePlayer, outOfBounds, splitEnemy } from './entities.js';
import { createDirector, directorTick, startRest, startWave, waveCleared } from './waves.js';
import { drawGameOver, drawHud, drawPaused, drawTitle } from './hud.js';
import { renderWorld } from './render.js';
import { applyShot } from './shots.js';
import { mulberry32, range } from './random.js';

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const audio = createAudio();
  const rng = mulberry32((Math.random() * 0xffffffff) >>> 0);

  // The starfield is fixed per session so the backdrop never jumps.
  const starRng = mulberry32(20261201);
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: starRng() * VIEW.width,
      y: starRng() * VIEW.height,
      size: starRng() < 0.85 ? 1 : 2,
      alpha: 0.3 + starRng() * 0.7,
      twinkle: 0.5 + starRng() * 2,
      phase: starRng() * Math.PI * 2,
    });
  }

  const game = {
    canvas,
    ctx,
    input,
    audio,
    rng,
    stars,
    state: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best: 0,
    combo: { count: 0, timer: 0 },
    muted: false,
    player: makePlayer(),
    enemies: [],
    bolts: [],
    pickups: [],
    particles: [],
    popups: [],
    director: createDirector(),
    shotMode: null,
  };

  function addPopup(x, y, text, color) {
    game.popups.push({ x, y, text, color, life: 0.9 });
  }

  function addScore(base, x, y, danger) {
    const mult = 1 + Math.min(game.combo.count, 8) * SCORING.comboStep;
    const value = Math.round(base * mult * (danger ? SCORING.dangerBonus : 1));
    game.score += value;
    addPopup(x, y, `+${value}`, danger ? PALETTE.danger : PALETTE.text);
    return value;
  }

  function registerKill() {
    game.combo.count += 1;
    game.combo.timer = SCORING.comboWindow;
  }

  function killEnemy(enemy, index) {
    const danger = dist2(enemy, game.player) < SCORING.dangerRadius * SCORING.dangerRadius;
    addScore(enemy.score, enemy.x, enemy.y, danger);
    registerKill();
    burst(game.particles, enemy.x, enemy.y, '#b388ff', game.rng, enemy.kind === 'splitter' ? 22 : 14);
    const drops = [];
    dropFor(enemy, game.rng, drops);
    game.pickups.push(...drops);
    if (enemy.kind === 'splitter') {
      game.enemies.push(...splitEnemy(enemy, game.rng));
      audio.enemyDown();
    } else {
      audio.enemyDown();
    }
    game.enemies.splice(index, 1);
  }

  function hurtPlayer() {
    const p = game.player;
    if (p.invulnerable > 0 || !p.alive) return;
    p.lives -= 1;
    p.invulnerable = PLAYER.invulnerableTime;
    audio.hurt();
    burst(game.particles, p.x, p.y, '#ffd94d', game.rng, 24, 260);
    game.combo.count = 0;
    game.combo.timer = 0;
    if (p.lives <= 0) {
      p.alive = false;
      game.state = 'over';
      game.best = Math.max(game.best, game.score);
      audio.gameOver();
      burst(game.particles, p.x, p.y, '#ffffff', game.rng, 40, 320);
    }
  }

  function fireBolt() {
    const p = game.player;
    if (p.fireCooldown > 0) return;
    p.fireCooldown = PLAYER.fireCooldown;
    const aim = input.aim();
    const angle = Math.atan2(aim.y - p.y, aim.x - p.x);
    game.bolts.push(makeBolt(p.x + Math.cos(angle) * 20, p.y + Math.sin(angle) * 20, angle));
    audio.shoot();
  }

  function startDash(move) {
    const p = game.player;
    if (p.dashCooldown > 0 || p.dashTime > 0) return;
    let dx = move.x;
    let dy = move.y;
    if (dx === 0 && dy === 0) {
      dx = Math.cos(p.angle);
      dy = Math.sin(p.angle);
    }
    const len = Math.hypot(dx, dy) || 1;
    p.vx = (dx / len) * PLAYER.dashSpeed;
    p.vy = (dy / len) * PLAYER.dashSpeed;
    p.dashTime = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    audio.dash();
    burst(game.particles, p.x, p.y, '#7df9ff', game.rng, 8, 120);
  }

  function startGame() {
    game.player = makePlayer();
    game.enemies = [];
    game.bolts = [];
    game.pickups = [];
    game.particles = [];
    game.popups = [];
    game.score = 0;
    game.combo = { count: 0, timer: 0 };
    game.director = createDirector();
    game.state = 'playing';
    startWave(game.director, 1);
    audio.start();
  }

  function stepPlayer(dt) {
    const p = game.player;
    if (!p.alive) return;
    const move = input.moveVector();
    if (p.dashTime > 0) {
      p.dashTime -= dt;
    } else {
      p.vx += move.x * PLAYER.accel * dt;
      p.vy += move.y * PLAYER.accel * dt;
      p.vx *= Math.pow(PLAYER.friction, dt * 60);
      p.vy *= Math.pow(PLAYER.friction, dt * 60);
      const speed = Math.hypot(p.vx, p.vy);
      if (speed > PLAYER.speed) {
        p.vx = (p.vx / speed) * PLAYER.speed;
        p.vy = (p.vy / speed) * PLAYER.speed;
      }
    }
    p.x = Math.max(p.radius, Math.min(VIEW.width - p.radius, p.x + p.vx * dt));
    p.y = Math.max(p.radius, Math.min(VIEW.height - p.radius, p.y + p.vy * dt));
    const aim = input.aim();
    if (Math.hypot(aim.x - p.x, aim.y - p.y) > 8) p.angle = Math.atan2(aim.y - p.y, aim.x - p.x);
    if (p.fireCooldown > 0) p.fireCooldown -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnerable > 0) p.invulnerable -= dt;
    if (input.wasPressed(KEYS.dash)) startDash(move);
    if (input.firing()) fireBolt();
  }

  function stepEnemies(dt) {
    const p = game.player;
    for (const e of game.enemies) {
      if (e.flash > 0) e.flash -= dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const want = Math.atan2(dy, dx);
      let turn = want - e.angle;
      while (turn > Math.PI) turn -= Math.PI * 2;
      while (turn < -Math.PI) turn += Math.PI * 2;
      e.angle += Math.max(-e.turn * dt, Math.min(e.turn * dt, turn));
      let speed = e.speed;
      if (e.kind === 'stinger') {
        e.lungeTimer -= dt;
        if (e.lungeTimer <= 0) {
          speed = e.speed * 2.4;
          if (e.lungeTimer <= -0.45) e.lungeTimer = range(game.rng, 1.2, 2.6);
        }
      }
      let vx = Math.cos(e.angle) * speed;
      let vy = Math.sin(e.angle) * speed;
      if (e.kind === 'drifter') {
        const perp = e.angle + Math.PI / 2;
        const wob = Math.sin(game.time * 2.4 + e.phase) * e.wobble * 60;
        vx += Math.cos(perp) * wob;
        vy += Math.sin(perp) * wob;
      }
      e.x += vx * dt;
      e.y += vy * dt;
      // Drifters that wander off wrap back in from the far edge.
      if (outOfBounds(e, 40)) {
        e.x = Math.max(20, Math.min(VIEW.width - 20, e.x));
        e.y = Math.max(20, Math.min(VIEW.height - 20, e.y));
        e.angle = Math.atan2(p.y - e.y, p.x - e.x);
      }
    }
  }

  function stepBolts(dt) {
    for (let i = game.bolts.length - 1; i >= 0; i--) {
      const b = game.bolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || outOfBounds(b, 30)) {
        game.bolts.splice(i, 1);
        continue;
      }
      for (let j = game.enemies.length - 1; j >= 0; j--) {
        const e = game.enemies[j];
        const rr = e.radius + b.radius;
        if (dist2(b, e) < rr * rr) {
          game.bolts.splice(i, 1);
          e.hp -= 1;
          e.flash = 0.12;
          audio.hit();
          burst(game.particles, b.x, b.y, '#ffe98a', game.rng, 5, 120);
          if (e.hp <= 0) killEnemy(e, j);
          break;
        }
      }
    }
  }

  function stepPickups(dt) {
    const p = game.player;
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.life -= dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.98;
      pk.vy *= 0.98;
      if (pk.life <= 0) {
        game.pickups.splice(i, 1);
        continue;
      }
      const d2 = dist2(pk, p);
      // Light orbs drift toward the moth when it gets close.
      if (pk.magnet && d2 < 120 * 120) {
        const d = Math.sqrt(d2) || 1;
        pk.x += ((p.x - pk.x) / d) * 260 * dt;
        pk.y += ((p.y - pk.y) / d) * 260 * dt;
      }
      const rr = pk.radius + p.radius;
      if (p.alive && d2 < rr * rr) {
        if (pk.kind === 'orb') {
          addScore(SCORING.orb, pk.x, pk.y, false);
          audio.orb();
        } else if (pk.kind === 'shard') {
          addScore(SCORING.shard, pk.x, pk.y, false);
          audio.shard();
        } else {
          p.lives = Math.min(PLAYER.maxLives, p.lives + 1);
          addPopup(pk.x, pk.y, '+1 LIFE', PALETTE.heart);
          audio.shard();
        }
        burst(game.particles, pk.x, pk.y, '#7df9ff', game.rng, 8, 140);
        game.pickups.splice(i, 1);
      }
    }
  }

  function stepCollisions() {
    const p = game.player;
    if (!p.alive || p.invulnerable > 0) return;
    for (const e of game.enemies) {
      const rr = e.radius + p.radius - 4;
      if (dist2(e, p) < rr * rr) {
        hurtPlayer();
        return;
      }
    }
  }

  function stepParticles(dt) {
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.popups.length - 1; i >= 0; i--) {
      const pop = game.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) game.popups.splice(i, 1);
    }
  }

  function step(dt) {
    game.time += dt;
    if (game.state !== 'playing') {
      stepParticles(dt);
      return;
    }
    if (game.combo.timer > 0) {
      game.combo.timer -= dt;
      if (game.combo.timer <= 0) game.combo.count = 0;
    }
    directorTick(game.director, dt, game.rng, game.enemies);
    stepPlayer(dt);
    stepEnemies(dt);
    stepBolts(dt);
    stepPickups(dt);
    stepCollisions();
    stepParticles(dt);
    if (waveCleared(game.director, game.enemies)) {
      game.score += SCORING.waveClear * game.director.wave;
      addPopup(VIEW.width / 2, VIEW.height / 2 - 20, `WAVE CLEAR +${SCORING.waveClear * game.director.wave}`, PALETTE.banner);
      audio.waveClear();
      startRest(game.director);
    }
  }
  game.step = step;

  function render() {
    renderWorld(ctx, game, game.time);
    if (game.state === 'title') drawTitle(ctx, game);
    else if (game.state === 'paused') drawPaused(ctx);
    else if (game.state === 'over') drawGameOver(ctx, game);
    if (game.state !== 'title') drawHud(ctx, game);
  }
  game.render = render;

  function frame(now) {
    const dt = Math.min(1 / 30, (now - (frame.last || now)) / 1000 || 1 / 60);
    frame.last = now;
    if (input.wasPressed(KEYS.mute)) {
      game.muted = audio.toggleMute();
    }
    if (game.state === 'title') {
      audio.unlock();
      if (input.wasPressed(KEYS.start) || input.mouseClicked()) startGame();
    } else if (game.state === 'playing') {
      if (input.wasPressed(KEYS.pause)) game.state = 'paused';
      else step(dt);
    } else if (game.state === 'paused') {
      if (input.wasPressed(KEYS.pause)) game.state = 'playing';
      if (input.wasPressed(KEYS.restart)) startGame();
    } else if (game.state === 'over') {
      step(dt);
      if (input.wasPressed(KEYS.restart)) startGame();
    }
    render();
    if (!game.shotMode) requestAnimationFrame(frame);
  }

  // Deterministic screenshot mode: ?shot=start|play|action|end&seed=N
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    game.shotMode = shot;
    const seed = Number(params.get('seed') || '7');
    applyShot(game, shot, seed, input);
    render();
  } else {
    requestAnimationFrame(frame);
  }

  return game;
}

const canvas = document.getElementById('game');
createGame(canvas);
