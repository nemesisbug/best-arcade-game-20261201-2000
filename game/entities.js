// Starfall Harvest — entities.
// Factories and wave tables: what falls, how fast, how many, and when the
// wave is done. Difficulty is a readable ramp — more shards, faster falls,
// more wisps — never a surprise the player could not see coming.
import { WORLD_W } from './sprites.js';

// A tiny seeded RNG so the screenshot modes (?shot=play etc.) can stage
// the exact same busy sky every time. Gameplay uses a random seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wave table: the whole difficulty curve in one place.
export function waveConfig(wave) {
  return {
    // Shards to catch before the wave clears.
    quota: 12 + wave * 4,
    // Seconds between shard spawns (shrinks, then floors).
    shardInterval: Math.max(0.55, 1.15 - wave * 0.07),
    // Fall speed range in px/s.
    fallMin: 55 + wave * 11,
    fallMax: 95 + wave * 16,
    // How many wisps drift at once (cap 8).
    wisps: Math.min(2 + wave, 8),
    // Wisp fall speed.
    wispMin: 26 + wave * 3,
    wispMax: 44 + wave * 4,
    // Chance a spawned shard is a nova (risk/reward, near a wisp).
    novaChance: Math.min(0.05 + wave * 0.008, 0.12),
    // Chance a spawn is a power-up instead of a shard.
    powerupChance: 0.07,
  };
}

export function makeShard(random, config, wave) {
  const speed = config.fallMin + random() * (config.fallMax - config.fallMin);
  return {
    kind: 'shard',
    x: 30 + random() * (WORLD_W - 60),
    y: -24,
    radius: 13,
    speed,
    swayPhase: random() * Math.PI * 2,
    swayAmp: 18 + random() * 26,
    swayFreq: 0.9 + random() * 1.1,
    rotation: random() * Math.PI,
    rotSpeed: (random() - 0.5) * 1.4,
    wave,
  };
}

export function makeNova(random, config, nearX) {
  const speed = (config.fallMin + config.fallMax) / 2;
  return {
    kind: 'nova',
    x: Math.max(36, Math.min(WORLD_W - 36, nearX + (random() - 0.5) * 130)),
    y: -24,
    radius: 15,
    speed: speed * 0.9,
    swayPhase: random() * Math.PI * 2,
    swayAmp: 12,
    swayFreq: 1.2,
    rotation: 0,
    rotSpeed: 0.8,
    wave: 0,
  };
}

export function makeWisp(random, config) {
  const speed = config.wispMin + random() * (config.wispMax - config.wispMin);
  const hunter = random() < 0.3;
  return {
    kind: 'wisp',
    x: 40 + random() * (WORLD_W - 80),
    y: -30,
    radius: 19 + random() * 5,
    // Hunters fall a touch faster so their lean toward the player reads.
    speed: hunter ? speed * 1.15 : speed,
    swayPhase: random() * Math.PI * 2,
    swayAmp: 26 + random() * 30,
    swayFreq: 0.5 + random() * 0.5,
    seed: random() * 100,
    // A few wisps lean toward the player instead of falling straight.
    hunter,
  };
}

const POWERUP_KINDS = ['shield', 'magnet', 'slow'];

export function makePowerup(random, config) {
  const kind = POWERUP_KINDS[Math.floor(random() * POWERUP_KINDS.length)];
  return {
    kind: 'powerup',
    power: kind,
    x: 40 + random() * (WORLD_W - 80),
    y: -24,
    radius: 17,
    speed: config.fallMin * 0.7,
    swayPhase: random() * Math.PI * 2,
    swayAmp: 14,
    swayFreq: 1.0,
    rotation: 0,
    rotSpeed: 0,
    wave: 0,
  };
}

// A burst of sparks for catches, hits and wave clears.
export function makeBurst(x, y, color, count, random) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const angle = random() * Math.PI * 2;
    const speed = 60 + random() * 220;
    parts.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 0.5 + random() * 0.5,
      maxLife: 1,
      size: 2 + random() * 3.5,
      color,
    });
  }
  return parts;
}
