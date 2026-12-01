// Starfall Harvest — entry point.
// Boots the game on the canvas, wires keyboard + mouse input, keeps the
// canvas crisp on high-DPI screens, and exposes a small read-only handle
// (window.__starfall) the play-test driver uses to check the game state.
import { Game } from './game.js';
import { SoundEngine } from './audio.js';
import { WORLD_W, WORLD_H } from './sprites.js';

const canvas = document.getElementById('game');
const sound = new SoundEngine();
const game = new Game(canvas, sound);

// Crisp rendering on retina displays: back the canvas with device pixels.
function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = WORLD_W * dpr;
  canvas.height = WORLD_H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

// Leaving the tab pauses a live game so a death never happens off-screen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.snapshot().phase === 'play') game.paused = true;
});

// Keyboard: arrows + WASD steer, Enter/Space start, R restarts, M mutes.
window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
    event.preventDefault();
  }
  game.onKeyDown(event.code);
});
window.addEventListener('keyup', (event) => game.onKeyUp(event.code));

// Mouse: the lantern glides toward the pointer; a click starts / restarts.
function pointerToWorld(event) {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * WORLD_W;
  const y = ((event.clientY - rect.top) / rect.height) * WORLD_H;
  return { x, y };
}
canvas.addEventListener('pointermove', (event) => {
  const { x, y } = pointerToWorld(event);
  game.onPointer(x, y);
});
canvas.addEventListener('pointerdown', (event) => {
  const { x, y } = pointerToWorld(event);
  game.onPointer(x, y);
  game.onClick();
});

// Screenshot modes (?shot=title|play|wave|over) stage a fixed scene
// through the same code the player runs; anything else starts on title.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) game.stageShot(shot);

game.start();

// Read-only handle for the play-test driver: state, plus a way to force
// the game-over screen so the driver can screenshot it after real play.
window.__starfall = {
  snapshot: () => game.snapshot(),
  start: () => game.startGame(),
  forceGameOver: (score) => {
    if (typeof score === 'number') game.score = score;
    game.lives = 0;
    game.gameOver();
  },
};
