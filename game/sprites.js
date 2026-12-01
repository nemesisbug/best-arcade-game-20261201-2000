// Starfall Harvest — sprites.
// Every visual is drawn procedurally on the canvas: no image files, no
// borrowed art. The palette is a deep indigo night, warm gold starlight
// for what you want, and cold violet for what you fear.
export const WORLD_W = 960;
export const WORLD_H = 600;
export const GROUND_Y = 556;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// A four-point star sparkle, the shape of every shard.
export function drawStarShape(ctx, x, y, radius, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  const outer = radius;
  const inner = radius * 0.38;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.restore();
}

// The night sky: gradient, aurora ribbons, a low moon, twinkling stars,
// and the glowing meadow the shards fall toward.
export function drawBackground(ctx, stars, time, slowmo) {
  const sky = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  sky.addColorStop(0, '#070818');
  sky.addColorStop(0.55, '#0d1030');
  sky.addColorStop(0.82, '#171a44');
  sky.addColorStop(1, '#1d2352');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);

  // Aurora ribbons drifting across the upper sky.
  ctx.save();
  ctx.globalAlpha = 0.16;
  for (let i = 0; i < 3; i++) {
    const hue = i === 0 ? 150 : i === 1 ? 280 : 200;
    ctx.fillStyle = `hsl(${hue} 80% 60%)`;
    ctx.beginPath();
    const baseY = 70 + i * 46;
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= WORLD_W; x += 40) {
      const wobble = Math.sin(x * 0.008 + time * 0.00022 + i * 2.1) * 26;
      ctx.lineTo(x, baseY + wobble + Math.sin(time * 0.00011 + i) * 10);
    }
    for (let x = WORLD_W; x >= 0; x -= 40) {
      ctx.lineTo(x, baseY + 42 + Math.sin(x * 0.01 + i) * 8);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // The moon, low and warm.
  ctx.save();
  const moonGlow = ctx.createRadialGradient(830, 92, 8, 830, 92, 90);
  moonGlow.addColorStop(0, 'rgba(255, 240, 200, 0.5)');
  moonGlow.addColorStop(1, 'rgba(255, 240, 200, 0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(730, 0, 200, 190);
  ctx.fillStyle = '#ffedbe';
  ctx.beginPath();
  ctx.arc(830, 92, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(214, 178, 120, 0.55)';
  ctx.beginPath();
  ctx.arc(820, 84, 7, 0, Math.PI * 2);
  ctx.arc(842, 102, 5, 0, Math.PI * 2);
  ctx.arc(830, 108, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Twinkling background stars.
  for (const star of stars) {
    const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(time * 0.001 * star.twinkle + star.phase));
    ctx.globalAlpha = twinkle * star.alpha;
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The meadow: a glowing hill line the shards fall toward.
  const meadow = ctx.createLinearGradient(0, GROUND_Y, 0, WORLD_H);
  meadow.addColorStop(0, '#1d4d2e');
  meadow.addColorStop(1, '#0a2414');
  ctx.fillStyle = meadow;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y + 14);
  for (let x = 0; x <= WORLD_W; x += 32) {
    ctx.lineTo(x, GROUND_Y + 8 + Math.sin(x * 0.02 + 1.7) * 6);
  }
  ctx.lineTo(WORLD_W, WORLD_H);
  ctx.lineTo(0, WORLD_H);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 255, 170, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= WORLD_W; x += 32) {
    const y = GROUND_Y + 8 + Math.sin(x * 0.02 + 1.7) * 6;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (slowmo) {
    ctx.fillStyle = 'rgba(90, 160, 255, 0.05)';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }
}

// Lumen, the lantern spirit you steer: a warm glowing orb with a tiny
// face, a flickering flame inside, and a soft trail behind it.
export function drawLumen(ctx, x, y, time, invulnerable, shield, trail) {
  // Trail of fading embers.
  for (let i = 0; i < trail.length; i++) {
    const t = trail[i];
    const age = 1 - i / trail.length;
    ctx.globalAlpha = age * 0.35;
    ctx.fillStyle = '#ffc95e';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4 + age * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const blink = invulnerable && Math.floor(time / 120) % 2 === 0;
  if (blink) ctx.globalAlpha = 0.35;

  const glow = ctx.createRadialGradient(x, y, 4, x, y, 58);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.85)');
  glow.addColorStop(0.5, 'rgba(255, 170, 60, 0.28)');
  glow.addColorStop(1, 'rgba(255, 170, 60, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 58, 0, Math.PI * 2);
  ctx.fill();

  // Body.
  const body = ctx.createRadialGradient(x - 6, y - 8, 2, x, y, 24);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.6, '#ffd76a');
  body.addColorStop(1, '#f5a623');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 60, 0, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Flame flicker inside.
  const flicker = 1 + Math.sin(time * 0.02) * 0.12;
  ctx.fillStyle = '#ff8c2e';
  ctx.beginPath();
  ctx.ellipse(x, y + 2, 6 * flicker, 9 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, 3 * flicker, 5 * flicker, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face: two bright eyes and a smile.
  ctx.fillStyle = '#3a2400';
  ctx.beginPath();
  ctx.arc(x - 7, y - 6, 2.6, 0, Math.PI * 2);
  ctx.arc(x + 7, y - 6, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3a2400';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(x, y + 4, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  // Little leaf sprout on top.
  ctx.strokeStyle = '#3fae5a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x, y - 21);
  ctx.quadraticCurveTo(x + 2, y - 28, x + 8, y - 30);
  ctx.stroke();
  ctx.fillStyle = '#58c96e';
  ctx.beginPath();
  ctx.ellipse(x + 10, y - 30, 6, 3.2, -0.5, 0, Math.PI * 2);
  ctx.fill();

  if (shield) {
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(110, 255, 190, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, 32 + Math.sin(time * 0.008) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(110, 255, 190, 0.35)';
    ctx.beginPath();
    ctx.arc(x, y, 36, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

// A gold star shard: warm, bright, the thing you want.
export function drawShard(ctx, x, y, radius, rotation, time) {
  const pulse = 1 + Math.sin(time * 0.006 + x) * 0.1;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 2.4);
  glow.addColorStop(0, 'rgba(255, 220, 120, 0.8)');
  glow.addColorStop(1, 'rgba(255, 200, 80, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  drawStarShape(ctx, x, y, radius * pulse, rotation);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  drawStarShape(ctx, x, y, radius * 0.55 * pulse, rotation);
  ctx.fill();
  // Hot white core so the shard reads at a glance, even shrunk.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.22 * pulse, 0, Math.PI * 2);
  ctx.fill();
}

// A nova shard: rare, cyan, worth five times a shard — and it spawns
// beside the wisps, so reaching for it is a risk.
export function drawNova(ctx, x, y, radius, time) {
  const pulse = 1 + Math.sin(time * 0.012) * 0.18;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 3);
  glow.addColorStop(0, 'rgba(120, 240, 255, 0.85)');
  glow.addColorStop(1, 'rgba(120, 240, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8ef2ff';
  drawStarShape(ctx, x, y, radius * pulse, time * 0.002);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  drawStarShape(ctx, x, y, radius * 0.5 * pulse, -time * 0.002);
  ctx.fill();
}

// A gloom wisp: cold violet smoke with hollow eyes. Touching one costs
// a life, so the eye stays on it.
export function drawWisp(ctx, x, y, radius, time, seed) {
  const wobble = Math.sin(time * 0.004 + seed) * 0.08;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, radius * 2.2);
  glow.addColorStop(0, 'rgba(178, 120, 255, 0.5)');
  glow.addColorStop(1, 'rgba(178, 120, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#5b2d8e';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a3fb0';
  ctx.beginPath();
  ctx.arc(x - radius * 0.25, y - radius * 0.2, radius * 0.72, 0, Math.PI * 2);
  ctx.fill();
  // Smoke wisps curling off the body.
  ctx.strokeStyle = 'rgba(150, 90, 220, 0.7)';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * radius * 0.5, y + radius * 0.7);
    ctx.quadraticCurveTo(
      x + i * radius * 0.6 + Math.sin(time * 0.005 + seed + i) * 6,
      y + radius * 1.15,
      x + i * radius * 0.4,
      y + radius * 1.5,
    );
    ctx.stroke();
  }
  // Hollow eyes.
  ctx.fillStyle = '#e8d5ff';
  ctx.save();
  ctx.translate(x, y - radius * 0.15);
  ctx.rotate(wobble);
  ctx.beginPath();
  ctx.ellipse(-radius * 0.32, 0, radius * 0.16, radius * 0.24, 0, 0, Math.PI * 2);
  ctx.ellipse(radius * 0.32, 0, radius * 0.16, radius * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2a0a44';
  ctx.beginPath();
  ctx.arc(x - radius * 0.32, y - radius * 0.15, radius * 0.07, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.32, y - radius * 0.15, radius * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

// Power-ups: shield (green bubble), magnet (gold ring), slow (blue clock).
export function drawPowerup(ctx, kind, x, y, time) {
  const bob = Math.sin(time * 0.005 + x) * 3;
  const cy = y + bob;
  const glow = ctx.createRadialGradient(x, cy, 2, x, cy, 34);
  const color = kind === 'shield' ? '110, 255, 190' : kind === 'magnet' ? '255, 210, 90' : '120, 180, 255';
  glow.addColorStop(0, `rgba(${color}, 0.7)`);
  glow.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, cy, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(10, 12, 38, 0.85)';
  ctx.beginPath();
  ctx.arc(x, cy, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgb(${color})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  if (kind === 'shield') {
    ctx.strokeStyle = '#6effbe';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, cy, 4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'magnet') {
    ctx.strokeStyle = '#ffd25a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, cy, 8, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, cy, 8, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#ffd25a';
    ctx.fillRect(x - 10.5, cy + 2, 5, 5);
    ctx.fillRect(x + 5.5, cy - 7, 5, 5);
  } else {
    ctx.strokeStyle = '#78b4ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x, cy - 5.5);
    ctx.moveTo(x, cy);
    ctx.lineTo(x + 4, cy);
    ctx.stroke();
  }
}

// A floating score popup (+10, +50, COMBO x4) that rises and fades.
export function drawPopup(ctx, popup) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
  ctx.font = `bold ${popup.size}px "Trebuchet MS", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(7, 8, 24, 0.8)';
  ctx.strokeText(popup.text, popup.x, popup.y);
  ctx.fillStyle = popup.color;
  ctx.fillText(popup.text, popup.x, popup.y);
  ctx.restore();
}

export { roundRect };
