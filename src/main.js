import { COLORS, GRID, SCORING, TIMINGS } from './config.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas?.getContext('2d') ?? null;

const hud = {
  score: document.getElementById('hud-score'),
  highScore: document.getElementById('hud-high-score'),
  level: document.getElementById('hud-level'),
  lives: document.getElementById('hud-lives'),
};

const state = {
  score: 0,
  highScore: 0,
  level: 1,
  lives: SCORING.INITIAL_LIVES,
  elapsedSec: 0,
  boardPx: GRID.LOGICAL_SIZE,
};

function syncCanvasSize() {
  if (!canvas || !ctx) return;
  const rect = canvas.getBoundingClientRect();
  const size = Math.max(1, Math.floor(Math.min(rect.width, rect.height)));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const target = Math.floor(size * dpr);

  if (canvas.width !== target || canvas.height !== target) {
    canvas.width = target;
    canvas.height = target;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.boardPx = size;
}

function updateHud() {
  if (hud.score) hud.score.textContent = String(state.score);
  if (hud.highScore) hud.highScore.textContent = String(state.highScore);
  if (hud.level) hud.level.textContent = String(state.level);
  if (hud.lives) hud.lives.textContent = String(state.lives);
}

function render(elapsedSec) {
  if (!ctx) return;
  const size = state.boardPx;
  const cell = size / GRID.COLS;

  ctx.fillStyle = COLORS.BG;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = COLORS.GRID_LINE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < GRID.COLS; i += 1) {
    const x = Math.round(i * cell) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size);
  }
  for (let j = 1; j < GRID.ROWS; j += 1) {
    const y = Math.round(j * cell) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
  }
  ctx.stroke();

  const inset = cell * 0.5;
  ctx.strokeStyle = COLORS.WALL_STROKE;
  ctx.lineWidth = 2;
  ctx.strokeRect(inset, inset, size - inset * 2, size - inset * 2);

  // Phase 1 heartbeat orb to verify 60 FPS animation loop
  const pulse = 0.75 + 0.25 * Math.sin(elapsedSec * 4);
  const center = size * 0.5;
  const radius = Math.max(4, cell * 0.32 * pulse);

  ctx.fillStyle = COLORS.HERO;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fill();
}

let lastTimestamp = null;

function tick(timestamp) {
  const dt = lastTimestamp !== null
    ? Math.min((timestamp - lastTimestamp) / 1000, TIMINGS.MAX_DT_SEC)
    : 0;
  lastTimestamp = timestamp;
  state.elapsedSec += dt;

  render(state.elapsedSec);
  window.requestAnimationFrame(tick);
}

function init() {
  if (!canvas || !ctx) return;
  syncCanvasSize();
  updateHud();
  window.addEventListener('resize', syncCanvasSize);
  window.requestAnimationFrame(tick);
}

init();
