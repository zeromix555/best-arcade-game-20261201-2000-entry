// config.js — every tuning number and colour for Lumen Moth, in one place.
// The game is a 2D canvas arcade game: a lumen moth gathers light orbs while
// void wasps hunt it. One rule to learn, waves that escalate, risk that pays.
export const VIEW = { width: 960, height: 640 };

export const PALETTE = {
  bgTop: '#0b0620',
  bgBottom: '#160a33',
  nebulaA: '#3b1d6e',
  nebulaB: '#0e3a5c',
  grid: 'rgba(120, 90, 255, 0.10)',
  player: '#ffd94d',
  playerGlow: '#ff9d00',
  bolt: '#ffe98a',
  orb: '#7df9ff',
  shard: '#ff7ad9',
  heart: '#ff5d73',
  wasp: '#b388ff',
  drifter: '#8ef0a0',
  splitter: '#ff9d5c',
  stinger: '#ff5d5d',
  text: '#f4f1ff',
  dim: '#a99fd6',
  danger: '#ff5d5d',
  banner: '#ffd94d',
};

export const PLAYER = {
  radius: 14,
  speed: 300,
  accel: 2400,
  friction: 0.86,
  fireCooldown: 0.16,
  boltSpeed: 620,
  boltRadius: 5,
  dashSpeed: 720,
  dashCooldown: 1.6,
  dashTime: 0.16,
  invulnerableTime: 1.6,
  maxLives: 3,
};

export const SCORING = {
  orb: 25,
  shard: 150,
  wasp: 100,
  drifter: 80,
  splitter: 120,
  splitterChild: 60,
  stinger: 140,
  waveClear: 250,
  dangerBonus: 2, // kills inside the danger ring pay double
  dangerRadius: 150,
  comboWindow: 3.0, // seconds between kills to keep the chain
  comboStep: 0.5, // +0.5x per chain step, capped below
  comboCap: 5,
};

export const WAVES = {
  baseSpawnInterval: 1.15, // seconds between spawns at wave 1
  spawnFloor: 0.32,
  waveLength: 22, // enemies per wave, +4 each wave
  waveStep: 4,
  restBetweenWaves: 3.0,
  orbDropChance: 0.55,
  shardDropChance: 0.08,
  heartDropChance: 0.02,
};

export const ENEMY = {
  wasp: { radius: 16, speed: 95, hp: 1, score: 100, turn: 2.6 },
  drifter: { radius: 14, speed: 70, hp: 1, score: 80, turn: 1.2 },
  splitter: { radius: 20, speed: 55, hp: 2, score: 120, turn: 1.8 },
  splitterChild: { radius: 11, speed: 150, hp: 1, score: 60, turn: 3.4 },
  stinger: { radius: 12, speed: 190, hp: 1, score: 140, turn: 4.2 },
};

export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  fire: ['Space'],
  dash: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP'],
  restart: ['KeyR'],
  mute: ['KeyM'],
  start: ['Enter', 'Space'],
};
