import { COLORS, GRID, SCORING, TIMINGS } from './config.js';
import { createGhostGang } from './entities/ghost.js';
import { createHero } from './entities/hero.js';
import { createInput } from './input.js';
import { createMaze, PILL, TILE } from './maze.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas?.getContext('2d') ?? null;

const hud = {
  score: document.getElementById('hud-score'),
  highScore: document.getElementById('hud-high-score'),
  level: document.getElementById('hud-level'),
  lives: document.getElementById('hud-lives'),
  overdriveFill: document.getElementById('overdrive-fill'),
};

const initialMaze = createMaze(1);

const COLLISION_RADIUS_TILES = 0.6;

const state = {
  score: 0,
  highScore: 0,
  level: 1,
  lives: SCORING.INITIAL_LIVES,
  paused: false,
  gameOver: false,
  overdriveMs: 0,
  ghostComboIndex: 0,
  elapsedSec: 0,
  boardPx: GRID.LOGICAL_SIZE,
  maze: initialMaze,
  hero: createHero(initialMaze.heroSpawn),
  ghosts: createGhostGang(initialMaze.ghostHub),
  input: null,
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

  if (hud.overdriveFill) {
    const ratio = Math.max(0, Math.min(1, state.overdriveMs / TIMINGS.POWER_PILL_DURATION_MS));
    hud.overdriveFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    const isWarning = state.overdriveMs > 0 && state.overdriveMs <= TIMINGS.POWER_PILL_WARNING_MS;
    const flickerOff = isWarning && Math.floor(state.elapsedSec * 10) % 2 === 1;
    hud.overdriveFill.style.opacity = flickerOff ? '0.35' : '1';
  }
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

function renderHero(cell, elapsedSec) {
  const { hero } = state;
  const heroX = (hero.x + 0.5) * cell;
  const heroY = (hero.y + 0.5) * cell;
  const radius = Math.max(4, cell * 0.32 * (0.9 + 0.1 * Math.sin(elapsedSec * 6)));

  ctx.fillStyle = COLORS.HERO;
  ctx.beginPath();
  ctx.arc(heroX, heroY, radius, 0, Math.PI * 2);
  ctx.fill();

  if (hero.dir) {
    ctx.fillStyle = COLORS.BG;
    ctx.beginPath();
    ctx.arc(
      heroX + hero.dir.dx * radius * 0.4,
      heroY + hero.dir.dy * radius * 0.4,
      Math.max(1.5, radius * 0.22),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
}

function renderGhosts(cell, elapsedSec) {
  const isWarning = state.overdriveMs > 0 && state.overdriveMs <= TIMINGS.POWER_PILL_WARNING_MS;
  const flickerAlt = isWarning && Math.floor(elapsedSec * 12) % 2 === 1;

  for (const ghost of state.ghosts) {
    const gx = (ghost.x + 0.5) * cell;
    const gy = (ghost.y + 0.5) * cell;
    const radius = Math.max(4, cell * 0.34);

    if (ghost.vulnerable) {
      const jitterX = isWarning ? (Math.sin(elapsedSec * 45 + ghost.y) * cell * 0.04) : 0;
      ctx.strokeStyle = flickerAlt ? COLORS.TEXT : COLORS.GHOST_VULNERABLE;
      ctx.fillStyle = flickerAlt ? 'rgba(226, 232, 240, 0.25)' : 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(gx + jitterX, gy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = ghost.color;
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    const eyeOffsetX = ghost.dir ? ghost.dir.dx * radius * 0.25 : 0;
    const eyeOffsetY = ghost.dir ? ghost.dir.dy * radius * 0.25 : 0;
    const eyeSpread = radius * 0.32;
    const eyeRadius = Math.max(1.5, radius * 0.16);

    ctx.fillStyle = COLORS.BG;
    ctx.beginPath();
    ctx.arc(gx - eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.arc(gx + eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderOverlay(size, label, color) {
  ctx.fillStyle = 'rgba(7, 9, 19, 0.72)';
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = color;
  ctx.font = `700 ${Math.max(18, Math.round(size * 0.055))}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, size / 2, size / 2);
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
  renderHero(cell, elapsedSec);
  renderGhosts(cell, elapsedSec);

  if (state.gameOver) {
    renderOverlay(size, 'GAME OVER', COLORS.GHOST_CIPHER);
  } else if (state.paused) {
    renderOverlay(size, 'PAUSED', COLORS.HERO);
  }
}

function addScore(delta) {
  if (delta <= 0) return;
  state.score += delta;
  if (state.score > state.highScore) {
    state.highScore = state.score;
  }
}

function resetPositions() {
  state.overdriveMs = 0;
  state.ghostComboIndex = 0;
  state.hero.reset(state.maze.heroSpawn);
  for (const ghost of state.ghosts) {
    ghost.respawn(state.maze.ghostHub);
  }
}

function handleGhostCollisions() {
  for (const ghost of state.ghosts) {
    const dist = Math.hypot(state.hero.x - ghost.x, state.hero.y - ghost.y);
    if (dist >= COLLISION_RADIUS_TILES) continue;

    if (ghost.vulnerable) {
      const idx = Math.min(state.ghostComboIndex, SCORING.GHOST_COMBO.length - 1);
      addScore(SCORING.GHOST_COMBO[idx]);
      state.ghostComboIndex += 1;
      ghost.respawn(state.maze.ghostHub);
    } else {
      state.lives = Math.max(0, state.lives - 1);
      if (state.lives === 0) {
        state.gameOver = true;
      }
      resetPositions();
      break;
    }
  }
}

function update(dt) {
  if (state.paused || state.gameOver) return;

  if (state.overdriveMs > 0) {
    state.overdriveMs = Math.max(0, state.overdriveMs - dt * 1000);
    if (state.overdriveMs === 0) {
      state.ghostComboIndex = 0;
      for (const ghost of state.ghosts) {
        ghost.setVulnerable(false);
      }
    }
  }

  const bufferedDir = state.input?.getBufferedDirection() ?? null;
  const result = state.hero.update(dt, state.maze, bufferedDir);

  if (result.consumedBuffer) {
    state.input?.clearBuffer();
  }
  if (result.scoreDelta > 0) {
    addScore(result.scoreDelta);
  }
  if (result.activatedOverdrive) {
    state.overdriveMs = TIMINGS.POWER_PILL_DURATION_MS;
    state.ghostComboIndex = 0;
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(true);
    }
  }

  const cipher = state.ghosts[0];
  for (const ghost of state.ghosts) {
    ghost.update(dt, state.maze, state.hero, cipher);
  }

  handleGhostCollisions();
}

let lastTimestamp = null;

function tick(timestamp) {
  const dt = lastTimestamp !== null
    ? Math.min((timestamp - lastTimestamp) / 1000, TIMINGS.MAX_DT_SEC)
    : 0;
  lastTimestamp = timestamp;
  state.elapsedSec += dt;

  update(dt);
  updateHud();
  render(state.elapsedSec);
  window.requestAnimationFrame(tick);
}

function init() {
  if (!canvas || !ctx) return;
  syncCanvasSize();
  state.input = createInput(canvas, {
    onTogglePause: () => {
      state.paused = !state.paused;
    },
  });
  updateHud();
  window.addEventListener('resize', syncCanvasSize);
  window.requestAnimationFrame(tick);
}

init();
