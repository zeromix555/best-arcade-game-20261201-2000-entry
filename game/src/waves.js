// waves.js — the spawn director: what each wave throws at the moth, and when.
// Waves escalate in count, speed and mix; a wave ends when everything spawned
// is dead, then a short rest and the next banner.
import { WAVES } from './config.js';
import { makeEnemy } from './entities.js';
import { pick } from './random.js';

const MIX = [
  ['wasp'],
  ['wasp', 'drifter'],
  ['wasp', 'drifter', 'splitter'],
  ['wasp', 'drifter', 'splitter', 'stinger'],
];

export function waveSize(wave) {
  return WAVES.waveLength + (wave - 1) * WAVES.waveStep;
}

export function waveMix(wave) {
  if (wave <= 1) return MIX[0];
  if (wave <= 2) return MIX[1];
  if (wave <= 4) return MIX[2];
  return MIX[3];
}

export function createDirector() {
  return {
    wave: 0,
    toSpawn: 0,
    spawnTimer: 0,
    spawnInterval: WAVES.baseSpawnInterval,
    restTimer: 0,
    bannerTimer: 0,
    bannerText: '',
  };
}

export function startWave(director, wave) {
  director.wave = wave;
  director.toSpawn = waveSize(wave);
  director.spawnInterval = Math.max(
    WAVES.spawnFloor,
    WAVES.baseSpawnInterval - (wave - 1) * 0.09,
  );
  director.spawnTimer = 0.4;
  director.restTimer = 0;
  director.bannerTimer = 2.2;
  director.bannerText = `WAVE ${wave}`;
}

export function startRest(director) {
  director.restTimer = WAVES.restBetweenWaves;
  director.bannerTimer = 0;
}

// One tick of spawning. Returns the enemies spawned this tick.
export function directorTick(director, dt, rng, enemies) {
  const spawned = [];
  if (director.bannerTimer > 0) director.bannerTimer -= dt;
  if (director.restTimer > 0) {
    director.restTimer -= dt;
    if (director.restTimer <= 0) startWave(director, director.wave + 1);
    return spawned;
  }
  if (director.toSpawn <= 0) return spawned;
  director.spawnTimer -= dt;
  if (director.spawnTimer <= 0) {
    director.spawnTimer = director.spawnInterval;
    const kind = pick(rng, waveMix(director.wave));
    const enemy = makeEnemy(kind, rng, director.wave);
    enemies.push(enemy);
    spawned.push(enemy);
    director.toSpawn -= 1;
  }
  return spawned;
}

export function waveCleared(director, enemies) {
  return director.toSpawn <= 0 && enemies.length === 0 && director.restTimer <= 0;
}
