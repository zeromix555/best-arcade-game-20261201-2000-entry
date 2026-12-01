// entities.js — the things that move: the moth, its bolts, the void insects,
// the light they drop, and the sparks they die in. Plain objects, no classes.
import { ENEMY, PLAYER, VIEW } from './config.js';
import { chance, range } from './random.js';

let nextId = 1;

export function makePlayer() {
  return {
    id: nextId++,
    x: VIEW.width / 2,
    y: VIEW.height / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    lives: PLAYER.maxLives,
    invulnerable: 0,
    dashTime: 0,
    dashCooldown: 0,
    fireCooldown: 0,
    alive: true,
  };
}

export function makeBolt(x, y, angle) {
  return {
    id: nextId++,
    kind: 'bolt',
    x,
    y,
    vx: Math.cos(angle) * PLAYER.boltSpeed,
    vy: Math.sin(angle) * PLAYER.boltSpeed,
    radius: PLAYER.boltRadius,
    life: 0.9,
  };
}

const SPAWN_EDGES = ['top', 'right', 'bottom', 'left'];

export function makeEnemy(kind, rng, wave) {
  const def = ENEMY[kind];
  const edge = SPAWN_EDGES[Math.floor(rng() * SPAWN_EDGES.length)];
  let x = 0;
  let y = 0;
  if (edge === 'top') {
    x = range(rng, 40, VIEW.width - 40);
    y = -30;
  } else if (edge === 'bottom') {
    x = range(rng, 40, VIEW.width - 40);
    y = VIEW.height + 30;
  } else if (edge === 'left') {
    x = -30;
    y = range(rng, 40, VIEW.height - 40);
  } else {
    x = VIEW.width + 30;
    y = range(rng, 40, VIEW.height - 40);
  }
  const speedScale = 1 + Math.min(0.6, (wave - 1) * 0.06);
  return {
    id: nextId++,
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    angle: rng() * Math.PI * 2,
    radius: def.radius,
    hp: def.hp,
    speed: def.speed * speedScale,
    turn: def.turn,
    score: def.score,
    // Drifters wobble on a sine; stingers telegraph then lunge.
    phase: rng() * Math.PI * 2,
    wobble: kind === 'drifter' ? range(rng, 0.6, 1.4) : 0,
    lungeTimer: kind === 'stinger' ? range(rng, 0.8, 2.2) : 0,
    flash: 0,
  };
}

export function makeOrb(x, y, kind, rng) {
  return {
    id: nextId++,
    kind, // 'orb' | 'shard' | 'heart'
    x,
    y,
    vx: range(rng, -30, 30),
    vy: range(rng, -30, 30),
    radius: kind === 'heart' ? 12 : kind === 'shard' ? 9 : 7,
    life: 12,
    phase: rng() * Math.PI * 2,
    magnet: kind === 'orb',
  };
}

export function makeParticle(x, y, color, rng, speed = 160) {
  const a = rng() * Math.PI * 2;
  const s = range(rng, speed * 0.3, speed);
  return {
    id: nextId++,
    x,
    y,
    vx: Math.cos(a) * s,
    vy: Math.sin(a) * s,
    radius: range(rng, 1.5, 3.5),
    color,
    life: range(rng, 0.35, 0.8),
    maxLife: 0.8,
  };
}

export function burst(particles, x, y, color, rng, count = 14, speed = 160) {
  for (let i = 0; i < count; i++) particles.push(makeParticle(x, y, color, rng, speed));
}

// A dead splitter becomes two fast children.
export function splitEnemy(enemy, rng) {
  const children = [];
  for (let i = 0; i < 2; i++) {
    const child = makeEnemy('splitterChild', rng, 1);
    child.x = enemy.x + (i === 0 ? -14 : 14);
    child.y = enemy.y;
    children.push(child);
  }
  return children;
}

// What an enemy drops when it dies.
export function dropFor(enemy, rng, drops) {
  const roll = rng();
  if (roll < 0.02) drops.push(makeOrb(enemy.x, enemy.y, 'heart', rng));
  else if (roll < 0.10) drops.push(makeOrb(enemy.x, enemy.y, 'shard', rng));
  else if (chance(rng, 0.55)) drops.push(makeOrb(enemy.x, enemy.y, 'orb', rng));
}

export function outOfBounds(e, margin = 60) {
  return e.x < -margin || e.x > VIEW.width + margin || e.y < -margin || e.y > VIEW.height + margin;
}

export function dist2(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}
