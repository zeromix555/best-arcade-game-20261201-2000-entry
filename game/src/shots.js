// shots.js — deterministic states for the screenshots (?shot=start|play|
// action|end&seed=N). Each one sets the field up, runs the world a fixed
// number of 1/60 s ticks with scripted input, and leaves one frame ready to
// capture. The same seed always renders the same frame.
import { SCORING, VIEW } from './config.js';
import { makeEnemy, makeOrb, burst } from './entities.js';
import { startWave } from './waves.js';
import { mulberry32 } from './random.js';

function runTicks(game, n, input) {
  for (let i = 0; i < n; i++) {
    // Scripted pilot: drift in a slow circle, firing at the nearest wasp.
    const t = i / 60;
    const cx = VIEW.width / 2 + Math.cos(t * 0.9) * 150;
    const cy = VIEW.height / 2 + Math.sin(t * 0.9) * 100;
    input.setMouse(cx + 180, cy - 120, true);
    const dx = cx - game.player.x;
    const dy = cy - game.player.y;
    input.inject('KeyD', dx > 12);
    input.inject('KeyA', dx < -12);
    input.inject('KeyS', dy > 12);
    input.inject('KeyW', dy < -12);
    game.step(1 / 60);
  }
  input.inject('KeyD', false);
  input.inject('KeyA', false);
  input.inject('KeyS', false);
  input.inject('KeyW', false);
  input.setMouse(VIEW.width / 2, VIEW.height / 2, false);
}

export function applyShot(game, name, seed, input) {
  const rng = mulberry32(seed);
  game.rng = rng;
  game.state = 'playing';
  game.score = 0;
  game.player.lives = 3;
  game.player.x = VIEW.width / 2;
  game.player.y = VIEW.height / 2;

  if (name === 'start') {
    game.state = 'title';
    game.best = 12480;
    // A few wasps drift behind the title card so it reads as a game.
    for (let i = 0; i < 5; i++) {
      const e = makeEnemy(i % 2 === 0 ? 'wasp' : 'drifter', rng, 1);
      e.x = 120 + i * 170;
      e.y = 90 + (i % 2) * 420;
      game.enemies.push(e);
    }
    for (let i = 0; i < 6; i++) game.pickups.push(makeOrb(140 + i * 130, 200 + (i % 3) * 120, 'orb', rng));
    game.step(1 / 60);
    return;
  }

  if (name === 'play') {
    startWave(game.director, 3);
    game.director.bannerTimer = 0;
    game.score = 1840;
    game.player.lives = 2;
    game.combo.count = 4;
    game.combo.timer = SCORING.comboWindow * 0.7;
    runTicks(game, 60 * 7, input);
    return;
  }

  if (name === 'action') {
    startWave(game.director, 5);
    game.director.bannerTimer = 0;
    game.score = 7390;
    game.player.lives = 1;
    game.combo.count = 8;
    game.combo.timer = SCORING.comboWindow * 0.85;
    // A splitter mid-burst, a shard on the field, wasps closing in.
    const splitter = makeEnemy('splitter', rng, 5);
    splitter.x = VIEW.width / 2 + 210;
    splitter.y = VIEW.height / 2 - 90;
    splitter.hp = 1;
    game.enemies.push(splitter);
    game.pickups.push(makeOrb(VIEW.width / 2 - 160, VIEW.height / 2 + 130, 'shard', rng));
    burst(game.particles, splitter.x, splitter.y, '#ff9d5c', rng, 18, 220);
    // The scripted pilot is invulnerable during the run so the frame stays
    // mid-action instead of tipping into game over; the HUD shows 1 life.
    game.player.invulnerable = 999;
    runTicks(game, 60 * 6, input);
    game.player.invulnerable = 0;
    game.player.lives = 1;
    game.combo.count = 8;
    game.combo.timer = SCORING.comboWindow * 0.85;
    return;
  }

  if (name === 'end') {
    startWave(game.director, 7);
    game.director.bannerTimer = 0;
    game.score = 12480;
    game.best = 12480;
    game.player.lives = 0;
    game.player.alive = false;
    game.state = 'over';
    game.enemies.push(makeEnemy('wasp', rng, 7));
    game.enemies[0].x = 180;
    game.enemies[0].y = 150;
    game.enemies.push(makeEnemy('stinger', rng, 7));
    game.enemies[1].x = VIEW.width - 190;
    game.enemies[1].y = VIEW.height - 160;
    burst(game.particles, VIEW.width / 2, VIEW.height / 2, '#ffd94d', rng, 26, 260);
    game.step(1 / 60);
    return;
  }

  // Unknown shot name: plain mid-game frame.
  startWave(game.director, 1);
  game.director.bannerTimer = 0;
  runTicks(game, 60 * 4, input);
}
