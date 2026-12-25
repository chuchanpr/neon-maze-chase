import { COLORS, GRID, SCORING, TIMINGS } from './config.js';
import { createMaze, PILL, TILE } from './maze.js';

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
  maze: createMaze(1),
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

function renderMaze(cell) {
  const { maze } = state;

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = x * cell;
      const py = y * cell;
      const tile = maze.grid[y][x];

      if (tile === TILE.WALL) {
        ctx.fillStyle = COLORS.WALL_GLOW;
        ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        ctx.strokeStyle = COLORS.WALL_STROKE;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
      } else if (tile === TILE.HUB) {
        ctx.fillStyle = 'rgba(224, 64, 251, 0.12)';
        ctx.fillRect(px, py, cell, cell);
      }
    }
  }
}

function renderPills(cell, elapsedSec) {
  const { maze } = state;
  const pulse = 0.82 + 0.18 * Math.sin(elapsedSec * 5);

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const pill = maze.pills[y][x];
      if (pill === PILL.NONE) continue;

      const cx = (x + 0.5) * cell;
      const cy = (y + 0.5) * cell;

      if (pill === PILL.STANDARD) {
        ctx.fillStyle = COLORS.PILL_STANDARD;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(2, cell * 0.11), 0, Math.PI * 2);
        ctx.fill();
      } else if (pill === PILL.POWER) {
        ctx.fillStyle = COLORS.PILL_POWER;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(4, cell * 0.25 * pulse), 0, Math.PI * 2);
        ctx.fill();
      } else if (pill === PILL.BONUS) {
        const r = Math.max(4, cell * 0.24 * pulse);
        ctx.fillStyle = COLORS.PILL_BONUS;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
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

  renderMaze(cell);
  renderPills(cell, elapsedSec);

  const heroX = (state.maze.heroSpawn.x + 0.5) * cell;
  const heroY = (state.maze.heroSpawn.y + 0.5) * cell;
  const radius = Math.max(4, cell * 0.32 * (0.85 + 0.15 * Math.sin(elapsedSec * 4)));
  ctx.fillStyle = COLORS.HERO;
  ctx.beginPath();
  ctx.arc(heroX, heroY, radius, 0, Math.PI * 2);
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
