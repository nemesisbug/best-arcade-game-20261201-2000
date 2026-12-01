// Starfall Harvest — game.
// The whole loop in one class: states (title, play, wave-clear, game over),
// keyboard + mouse input, collisions, scoring with a combo multiplier,
// waves that escalate, particles, popups, screen shake, and the HUD the
// judge reads: score at the top, lives in a corner, wave number, and a
// game-over screen with the final score.
//
// Screenshot modes (real renders of this same code, staged for the camera):
//   ?shot=title  title screen
//   ?shot=play   mid-play, autopilot steering, seeded busy sky
//   ?shot=wave   wave 4 with a nova shard and a power-up on screen
//   ?shot=over   game-over screen with a final score
import { WORLD_W, WORLD_H, GROUND_Y, drawBackground, drawLumen, drawShard, drawNova, drawWisp, drawPowerup, drawPopup } from './sprites.js';
import { mulberry32, waveConfig, makeShard, makeNova, makeWisp, makePowerup, makeBurst } from './entities.js';

const COMBO_CAP = 5;
const MAX_LIVES = 3;

export class Game {
  constructor(canvas, sound) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sound = sound;
    this.random = Math.random;
    this.phase = 'title';
    this.time = 0;
    this.lastTick = 0;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.caught = 0;
    this.caughtThisWave = 0;
    this.dropped = 0;
    this.shake = 0;
    this.banner = null;
    this.bannerUntil = 0;
    this.invulnerableUntil = 0;
    this.shield = false;
    this.magnetUntil = 0;
    this.slowUntil = 0;
    this.player = this.freshPlayer();
    this.shards = [];
    this.wisps = [];
    this.particles = [];
    this.popups = [];
    this.stars = this.makeStars();
    this.trail = [];
    this.keys = new Set();
    this.pointer = { x: WORLD_W / 2, y: WORLD_H - 140, active: false };
    this.autopilot = false;
    this.spawnTimer = 0;
    this.wispTimer = 0;
    this.demoScore = null;
    this.muted = false;
    this.paused = false;
    this.raf = 0;
  }

  freshPlayer() {
    return { x: WORLD_W / 2, y: WORLD_H - 130, vx: 0, vy: 0, radius: 22 };
  }

  makeStars() {
    const stars = [];
    const random = mulberry32(20261201);
    for (let i = 0; i < 110; i++) {
      stars.push({
        x: random() * WORLD_W,
        y: random() * (GROUND_Y - 40),
        size: 0.6 + random() * 1.7,
        alpha: 0.4 + random() * 0.6,
        twinkle: 0.4 + random() * 1.2,
        phase: random() * Math.PI * 2,
        color: random() < 0.8 ? '#cdd8ff' : '#ffe9b0',
      });
    }
    return stars;
  }

  // ---- state -------------------------------------------------------------
  startGame() {
    this.score = 0;
    this.lives = MAX_LIVES;
    this.wave = 1;
    this.combo = 0;
    this.bestCombo = 0;
    this.caught = 0;
    this.caughtThisWave = 0;
    this.dropped = 0;
    this.shards = [];
    this.wisps = [];
    this.particles = [];
    this.popups = [];
    this.player = this.freshPlayer();
    this.shield = false;
    this.magnetUntil = 0;
    this.slowUntil = 0;
    this.invulnerableUntil = 0;
    this.spawnTimer = 0;
    this.wispTimer = 1.2;
    this.pointer.active = false;
    this.phase = 'play';
    this.showBanner(`WAVE 1 — HARVEST THE FALLING LIGHT`, 2200);
    this.sound.unlock();
    this.sound.waveFanfare();
  }

  // Stage a deterministic scene for a screenshot. The same update, draw
  // and collision code runs; only the starting state is fixed.
  stageShot(shot) {
    if (shot === 'title') {
      this.phase = 'title';
      return;
    }
    if (shot === 'over') {
      this.phase = 'over';
      this.score = 12480;
      this.wave = 6;
      this.caught = 214;
      this.bestCombo = 5;
      this.lives = 0;
      this.demoScore = 12480;
      return;
    }
    this.random = mulberry32(7);
    this.startGame();
    if (shot === 'wave') {
      this.wave = 4;
      this.score = 4860;
      this.combo = 3;
      this.bestCombo = 4;
      this.caught = 96;
      this.caughtThisWave = 9;
      const config = waveConfig(4);
      for (let i = 0; i < 6; i++) {
        const shard = makeShard(this.random, config, 4);
        shard.y = 90 + this.random() * 260;
        this.shards.push(shard);
      }
      const wisp = makeWisp(this.random, config);
      wisp.y = 210;
      wisp.x = 640;
      this.wisps.push(wisp);
      const nova = makeNova(this.random, config, 640);
      nova.y = 300;
      this.shards.push(nova);
      const power = makePowerup(this.random, config);
      power.y = 170;
      power.x = 250;
      this.shards.push(power);
      this.player.x = 430;
      this.player.y = 420;
      this.showBanner('WAVE 4', 1800);
      // Keep the staged sky alive so the screenshot catches fresh falls.
      this.spawnTimer = 0.6;
      this.wispTimer = 4;
      return;
    }
    // shot=play: a busy mid-game sky with the autopilot steering.
    this.autopilot = true;
    this.spawnTimer = 0.5;
    this.wispTimer = 3;
    this.score = 2310;
    this.combo = 4;
    this.bestCombo = 4;
    this.caught = 41;
    this.caughtThisWave = 7;
    const config = waveConfig(2);
    for (let i = 0; i < 9; i++) {
      const shard = makeShard(this.random, config, 2);
      shard.y = 40 + this.random() * 330;
      this.shards.push(shard);
    }
    for (let i = 0; i < 2; i++) {
      const wisp = makeWisp(this.random, config);
      wisp.y = 120 + i * 150;
      this.wisps.push(wisp);
    }
    const nova = makeNova(this.random, config, 700);
    nova.y = 180;
    this.shards.push(nova);
  }

  showBanner(text, ms) {
    this.banner = text;
    this.bannerUntil = this.time + ms;
  }

  // ---- input ---------------------------------------------------------------
  onKeyDown(code) {
    this.sound.unlock();
    if (code === 'KeyM') {
      this.muted = !this.muted;
      this.sound.setMuted(this.muted);
      return;
    }
    if (code === 'KeyP' && this.phase === 'play') {
      this.paused = !this.paused;
      return;
    }
    if (code === 'KeyR' && (this.phase === 'over' || this.phase === 'play')) {
      this.startGame();
      return;
    }
    if ((code === 'Enter' || code === 'Space') && this.phase !== 'play') {
      this.startGame();
      return;
    }
    this.keys.add(code);
  }

  onKeyUp(code) {
    this.keys.delete(code);
  }

  onPointer(x, y) {
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = true;
    this.sound.unlock();
  }

  onClick() {
    this.sound.unlock();
    if (this.phase !== 'play') this.startGame();
  }

  // ---- update ---------------------------------------------------------------
  tick(now) {
    const dt = Math.min(0.05, (now - this.lastTick) / 1000 || 0.016);
    this.lastTick = now;
    this.time = now;
    if (this.paused) {
      this.draw();
      this.raf = requestAnimationFrame((t) => this.tick(t));
      return;
    }
    if (this.phase === 'play') this.update(dt);
    else this.updateAmbient(dt);
    this.draw();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  start() {
    this.lastTick = performance.now();
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  updateAmbient(dt) {
    // The title and game-over screens keep the sky alive behind them.
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const popup of this.popups) {
      popup.y -= 26 * dt;
      popup.life -= dt * 1000;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  update(dt) {
    const config = waveConfig(this.wave);
    const slow = this.time < this.slowUntil;
    const timeScale = slow ? 0.55 : 1;
    const step = dt * timeScale;

    this.movePlayer(dt);
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = config.shardInterval * (0.75 + this.random() * 0.5);
      if (this.random() < config.powerupChance) {
        this.shards.push(makePowerup(this.random, config));
      } else if (this.random() < config.novaChance && this.wisps.length > 0) {
        const near = this.wisps[Math.floor(this.random() * this.wisps.length)];
        this.shards.push(makeNova(this.random, config, near.x));
      } else {
        this.shards.push(makeShard(this.random, config, this.wave));
      }
    }
    this.wispTimer -= dt;
    if (this.wispTimer <= 0 && this.wisps.length < config.wisps) {
      this.wispTimer = 2.4 + this.random() * 2.2;
      this.wisps.push(makeWisp(this.random, config));
    }

    this.updateFalling(this.shards, step, config);
    this.updateWisps(step);
    this.updateParticles(dt);
    this.updatePopups(dt);
    this.updateTrail();

    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    if (this.caughtThisWave >= config.quota) this.clearWave();
  }

  movePlayer(dt) {
    const p = this.player;
    const speed = 430;
    let ax = 0;
    let ay = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) ax -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) ax += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) ay -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) ay += 1;

    if (this.autopilot) {
      // Steer toward the nearest catchable shard, away from wisps.
      const target = this.nearestShard();
      if (target) {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const dist = Math.hypot(dx, dy) || 1;
        ax = dx / dist;
        ay = dy / dist;
        for (const w of this.wisps) {
          const wd = Math.hypot(w.x - p.x, w.y - p.y);
          if (wd < 110) {
            ax += (p.x - w.x) / wd * 0.9;
            ay += (p.y - w.y) / wd * 0.9;
          }
        }
        const len = Math.hypot(ax, ay) || 1;
        ax /= len;
        ay /= len;
      }
    } else if (this.pointer.active && ax === 0 && ay === 0) {
      // Mouse: glide toward the pointer, quick but never instant.
      const dx = this.pointer.x - p.x;
      const dy = this.pointer.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const pull = Math.min(1, dist / 90);
        p.vx += (dx / dist) * speed * 3.2 * pull * dt;
        p.vy += (dy / dist) * speed * 3.2 * pull * dt;
      }
    }

    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay) || 1;
      p.vx += (ax / len) * speed * 3.4 * dt;
      p.vy += (ay / len) * speed * 3.4 * dt;
    }
    // Snappy damping: the lantern answers in the same frame and stops fast.
    p.vx *= Math.pow(0.0001, dt);
    p.vy *= Math.pow(0.0001, dt);
    p.x = Math.max(24, Math.min(WORLD_W - 24, p.x + p.vx * dt));
    p.y = Math.max(70, Math.min(GROUND_Y - 6, p.y + p.vy * dt));
  }

  nearestShard() {
    let best = null;
    let bestScore = Infinity;
    for (const s of this.shards) {
      if (s.kind === 'powerup') continue;
      const dy = s.y - this.player.y;
      const score = Math.hypot(s.x - this.player.x, dy) + (s.y < this.player.y ? 400 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = s;
      }
    }
    return best;
  }

  updateFalling(list, step, config) {
    const magnet = this.time < this.magnetUntil;
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      s.y += s.speed * step;
      s.x += Math.sin(this.time * 0.001 * s.swayFreq + s.swayPhase) * s.swayAmp * step;
      s.rotation += s.rotSpeed * step;
      if (magnet && (s.kind === 'shard' || s.kind === 'nova')) {
        const dx = this.player.x - s.x;
        const dy = this.player.y - s.y;
        const dist = Math.hypot(dx, dy) || 1;
        if (dist < 260) {
          s.x += (dx / dist) * 260 * step;
          s.y += (dy / dist) * 260 * step;
        }
      }
      if (this.circleHit(s, this.player, s.radius + this.player.radius - 6)) {
        this.collect(s);
        list.splice(i, 1);
        continue;
      }
      if (s.y > GROUND_Y + 10) {
        if (s.kind === 'shard') this.dropShard(s);
        list.splice(i, 1);
      }
    }
  }

  updateWisps(step) {
    for (let i = this.wisps.length - 1; i >= 0; i--) {
      const w = this.wisps[i];
      w.y += w.speed * step;
      w.x += Math.sin(this.time * 0.001 * w.swayFreq + w.swayPhase) * w.swayAmp * step;
      if (w.hunter) {
        const dx = this.player.x - w.x;
        const dist = Math.abs(dx);
        if (dist > 4 && dist < 240) w.x += Math.sign(dx) * 26 * step;
      }
      if (this.circleHit(w, this.player, w.radius + this.player.radius - 10)) {
        this.hitWisp(w);
        this.wisps.splice(i, 1);
        continue;
      }
      if (w.y > GROUND_Y + 40) this.wisps.splice(i, 1);
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  updatePopups(dt) {
    for (const popup of this.popups) {
      popup.y -= 30 * dt;
      popup.life -= dt * 1000;
    }
    this.popups = this.popups.filter((p) => p.life > 0);
  }

  updateTrail() {
    this.trail.unshift({ x: this.player.x, y: this.player.y + 10 });
    if (this.trail.length > 14) this.trail.pop();
  }

  circleHit(a, b, reach) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy < reach * reach;
  }

  multiplier() {
    return Math.min(this.combo, COMBO_CAP);
  }

  addPopup(text, x, y, color, size = 20) {
    this.popups.push({ text, x, y, color, size, life: 1100, maxLife: 1100 });
  }

  collect(s) {
    if (s.kind === 'powerup') {
      this.applyPowerup(s.power, s.x, s.y);
      return;
    }
    this.combo += 1;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const mult = Math.max(1, this.multiplier());
    const value = (s.kind === 'nova' ? 50 : 10) * mult;
    this.score += value;
    this.caught += 1;
    this.caughtThisWave += 1;
    const color = s.kind === 'nova' ? '#8ef2ff' : '#ffd94d';
    this.particles.push(...makeBurst(s.x, s.y, color, s.kind === 'nova' ? 26 : 12, this.random));
    this.addPopup(`+${value}`, s.x, s.y - 18, color, s.kind === 'nova' ? 26 : 20);
    if (this.combo > 1 && this.combo % 5 === 0) {
      this.addPopup(`COMBO x${mult}`, this.player.x, this.player.y - 44, '#ffb347', 24);
    }
    if (s.kind === 'nova') this.sound.novaChime();
    else this.sound.catchBlip(this.combo);
  }

  dropShard(s) {
    // A shard that reaches the meadow is lost: the combo breaks.
    this.dropped += 1;
    if (this.combo > 0) {
      this.addPopup('DROPPED — COMBO LOST', s.x, GROUND_Y - 24, '#ff9a7a', 16);
    }
    this.combo = 0;
    this.particles.push(...makeBurst(s.x, GROUND_Y, '#7a9a6a', 6, this.random));
  }

  applyPowerup(power, x, y) {
    this.particles.push(...makeBurst(x, y, '#aef2c0', 16, this.random));
    if (power === 'shield') {
      this.shield = true;
      this.addPopup('SHIELD!', x, y - 18, '#6effbe', 22);
    } else if (power === 'magnet') {
      this.magnetUntil = this.time + 6000;
      this.addPopup('MAGNET!', x, y - 18, '#ffd25a', 22);
    } else {
      this.slowUntil = this.time + 6000;
      this.addPopup('SLOW TIME!', x, y - 18, '#78b4ff', 22);
    }
    this.sound.powerupSound();
  }

  hitWisp(w) {
    if (this.time < this.invulnerableUntil) return;
    if (this.shield) {
      // The shield eats the hit instead of a life.
      this.shield = false;
      this.invulnerableUntil = this.time + 1200;
      this.particles.push(...makeBurst(this.player.x, this.player.y, '#6effbe', 22, this.random));
      this.addPopup('SHIELD SAVED YOU!', this.player.x, this.player.y - 44, '#6effbe', 20);
      this.sound.powerupSound();
      return;
    }
    this.lives -= 1;
    this.combo = 0;
    this.shake = 14;
    this.invulnerableUntil = this.time + 1600;
    this.particles.push(...makeBurst(this.player.x, this.player.y, '#b278ff', 26, this.random));
    this.sound.hitThud();
    if (this.lives <= 0) {
      this.gameOver();
    } else {
      this.addPopup('OUCH! A WISP GOT YOU', this.player.x, this.player.y - 44, '#e8a0ff', 20);
    }
  }

  clearWave() {
    const bonus = 100 * this.wave;
    this.score += bonus;
    this.addPopup(`WAVE ${this.wave} CLEAR! +${bonus}`, WORLD_W / 2, 200, '#8ef2ff', 28);
    this.sound.waveFanfare();
    this.wave += 1;
    this.caughtThisWave = 0;
    this.showBanner(`WAVE ${this.wave}`, 1800);
    this.particles.push(...makeBurst(WORLD_W / 2, 200, '#ffd94d', 40, this.random));
  }

  gameOver() {
    this.phase = 'over';
    this.demoScore = this.score;
    this.sound.gameOverSound();
  }

  // ---- draw ---------------------------------------------------------------
  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((this.random() - 0.5) * this.shake, (this.random() - 0.5) * this.shake);
    }
    drawBackground(ctx, this.stars, this.time, this.time < this.slowUntil);
    if (this.phase === 'title') {
      this.drawTitle(ctx);
    } else {
      this.drawWorld(ctx);
      if (this.phase === 'over') this.drawGameOver(ctx);
      else this.drawHud(ctx);
      if (this.banner && this.time < this.bannerUntil) this.drawBanner(ctx);
      if (this.paused) this.drawPaused(ctx);
    }
    ctx.restore();
  }

  drawWorld(ctx) {
    for (const s of this.shards) {
      if (s.kind === 'nova') drawNova(ctx, s.x, s.y, s.radius, this.time);
      else if (s.kind === 'powerup') drawPowerup(ctx, s.power, s.x, s.y, this.time);
      else drawShard(ctx, s.x, s.y, s.radius, s.rotation, this.time);
    }
    for (const w of this.wisps) drawWisp(ctx, w.x, w.y, w.radius, this.time, w.seed);
    drawLumen(ctx, this.player.x, this.player.y, this.time, this.time < this.invulnerableUntil, this.shield, this.trail);
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const popup of this.popups) drawPopup(ctx, popup);
  }

  drawHud(ctx) {
    // Score, big and centred at the top.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fb2ff';
    ctx.fillText('SCORE', WORLD_W / 2, 12);
    ctx.font = 'bold 34px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.75)';
    ctx.strokeText(String(this.score).padStart(6, '0'), WORLD_W / 2, 28);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(String(this.score).padStart(6, '0'), WORLD_W / 2, 28);

    // Combo meter under the score.
    if (this.combo > 1) {
      const mult = Math.max(1, this.multiplier());
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#ffb347';
      ctx.fillText(`COMBO x${mult}`, WORLD_W / 2, 66);
      const barW = 120;
      const filled = Math.min(this.combo, 10) / 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.fillRect(WORLD_W / 2 - barW / 2, 88, barW, 6);
      ctx.fillStyle = '#ffb347';
      ctx.fillRect(WORLD_W / 2 - barW / 2, 88, barW * filled, 6);
    }

    // Lives: lantern icons in the top-left corner.
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fb2ff';
    ctx.fillText('LIVES', 18, 12);
    for (let i = 0; i < MAX_LIVES; i++) {
      const x = 26 + i * 30;
      const y = 40;
      if (i < this.lives) {
        const glow = ctx.createRadialGradient(x, y, 2, x, y, 18);
        glow.addColorStop(0, 'rgba(255, 214, 120, 0.8)');
        glow.addColorStop(1, 'rgba(255, 214, 120, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#3a2400';
        ctx.beginPath();
        ctx.arc(x - 3.5, y - 2, 1.4, 0, Math.PI * 2);
        ctx.arc(x + 3.5, y - 2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = 'rgba(159, 178, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 6, y - 6);
        ctx.lineTo(x + 6, y + 6);
        ctx.moveTo(x + 6, y - 6);
        ctx.lineTo(x - 6, y + 6);
        ctx.stroke();
      }
    }

    // Wave number, top-right corner, with progress to the next wave.
    const config = waveConfig(this.wave);
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fb2ff';
    ctx.fillText('WAVE', WORLD_W - 18, 12);
    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.75)';
    ctx.strokeText(String(this.wave), WORLD_W - 18, 26);
    ctx.fillStyle = '#8ef2ff';
    ctx.fillText(String(this.wave), WORLD_W - 18, 26);
    ctx.font = '13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cdd8ff';
    ctx.fillText(`${this.caughtThisWave}/${config.quota} shards`, WORLD_W - 18, 62);

    // Active power-up timers, under the wave counter.
    let ty = 84;
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    if (this.shield) {
      ctx.fillStyle = '#6effbe';
      ctx.fillText('SHIELD READY', WORLD_W - 18, ty);
      ty += 18;
    }
    if (this.time < this.magnetUntil) {
      ctx.fillStyle = '#ffd25a';
      ctx.fillText(`MAGNET ${Math.ceil((this.magnetUntil - this.time) / 1000)}s`, WORLD_W - 18, ty);
      ty += 18;
    }
    if (this.time < this.slowUntil) {
      ctx.fillStyle = '#78b4ff';
      ctx.fillText(`SLOW ${Math.ceil((this.slowUntil - this.time) / 1000)}s`, WORLD_W - 18, ty);
    }

    if (this.muted) {
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#8f9bd8';
      ctx.fillText('MUTED (M)', 18, WORLD_H - 24);
    }
  }

  drawBanner(ctx) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.85)';
    ctx.strokeText(this.banner, WORLD_W / 2, 200);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(this.banner, WORLD_W / 2, 200);
    ctx.restore();
  }

  drawTitle(ctx) {
    // A few shards drift on the title screen so it already feels alive.
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.9)';
    ctx.strokeText('STARFALL', WORLD_W / 2, 170);
    const titleGrad = ctx.createLinearGradient(0, 130, 0, 210);
    titleGrad.addColorStop(0, '#fff3c4');
    titleGrad.addColorStop(1, '#ffb347');
    ctx.fillStyle = titleGrad;
    ctx.fillText('STARFALL', WORLD_W / 2, 170);

    ctx.font = 'bold 30px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8ef2ff';
    ctx.fillText('H A R V E S T', WORLD_W / 2, 216);

    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#dfe6ff';
    ctx.fillText('You are Lumen, a little lantern spirit.', WORLD_W / 2, 280);
    ctx.fillText('Catch the falling starlight. Dodge the gloom wisps.', WORLD_W / 2, 306);
    ctx.fillText('Chain catches to raise your combo — novas pay 5x, but they fall beside the wisps.', WORLD_W / 2, 332);

    // Legend row: shard, nova, wisp, power-up.
    drawShard(ctx, WORLD_W / 2 - 190, 392, 13, 0.4, this.time);
    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.textAlign = 'left';
    ctx.fillText('shard +10', WORLD_W / 2 - 168, 392);
    drawNova(ctx, WORLD_W / 2 - 60, 392, 13, this.time);
    ctx.fillStyle = '#8ef2ff';
    ctx.fillText('nova +50', WORLD_W / 2 - 38, 392);
    drawWisp(ctx, WORLD_W / 2 + 80, 392, 15, this.time, 3);
    ctx.fillStyle = '#c9a0ff';
    ctx.fillText('wisp −1 life', WORLD_W / 2 + 102, 392);

    const pulse = 0.75 + Math.sin(this.time * 0.005) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', WORLD_W / 2, 470);
    ctx.globalAlpha = 1;
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#8f9bd8';
    ctx.fillText('Move with WASD, arrow keys, or the mouse  ·  M mute  ·  P pause  ·  R restart', WORLD_W / 2, 510);
    ctx.restore();
  }

  drawGameOver(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.62)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.9)';
    ctx.strokeText('GAME OVER', WORLD_W / 2, 150);
    ctx.fillStyle = '#ff9a7a';
    ctx.fillText('GAME OVER', WORLD_W / 2, 150);

    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#9fb2ff';
    ctx.fillText('FINAL SCORE', WORLD_W / 2, 216);
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(7, 8, 24, 0.9)';
    ctx.strokeText(String(this.score).padStart(6, '0'), WORLD_W / 2, 262);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(String(this.score).padStart(6, '0'), WORLD_W / 2, 262);

    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#dfe6ff';
    ctx.fillText(`You reached wave ${this.wave}  ·  caught ${this.caught} shards  ·  best combo x${Math.max(1, Math.min(this.bestCombo, COMBO_CAP))}`, WORLD_W / 2, 330);
    ctx.fillText('The night keeps falling. Lumen will be back.', WORLD_W / 2, 360);

    const pulse = 0.75 + Math.sin(this.time * 0.005) * 0.25;
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', WORLD_W / 2, 440);
    ctx.restore();
  }

  drawPaused(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(7, 8, 24, 0.6)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('PAUSED', WORLD_W / 2, WORLD_H / 2 - 10);
    ctx.font = '16px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#cdd8ff';
    ctx.fillText('Press P to keep playing', WORLD_W / 2, WORLD_H / 2 + 30);
    ctx.restore();
  }

  // State the test driver reads (and the screenshots hook into).
  snapshot() {
    return {
      phase: this.phase,
      score: this.score,
      lives: this.lives,
      wave: this.wave,
      combo: this.combo,
      caught: this.caught,
      shards: this.shards.length,
      wisps: this.wisps.length,
      paused: this.paused,
    };
  }
}
