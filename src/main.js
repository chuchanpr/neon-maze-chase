import { GRID, SCORING, TIMINGS } from './config.js';
import { createGhostGang } from './entities/ghost.js';
import { createHero } from './entities/hero.js';
import { createInput } from './input.js';
import { createMaze } from './maze.js';
import { createRenderer } from './renderer.js';
import { loadHighScore, saveHighScore } from './storage.js';

const canvas = document.getElementById('game-canvas');
const ctx = canvas?.getContext('2d') ?? null;
const renderer = createRenderer(ctx);

const hud = {
  score: document.getElementById('hud-score'),
  highScore: document.getElementById('hud-high-score'),
  level: document.getElementById('hud-level'),
  lives: document.getElementById('hud-lives'),
  overdriveFill: document.getElementById('overdrive-fill'),
};

const initialMaze = createMaze(1);

const COLLISION_RADIUS_TILES = 0.6;
const LEVEL_CLEAR_DURATION_MS = 1800;

const state = {
  score: 0,
  highScore: loadHighScore(),
  level: 1,
  lives: SCORING.INITIAL_LIVES,
  paused: false,
  gameOver: false,
  levelClearMs: 0,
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

function addScore(delta) {
  if (delta <= 0) return;
  state.score += delta;
  if (state.score > state.highScore) {
    state.highScore = saveHighScore(state.score);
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

function advanceLevel() {
  state.level += 1;
  state.maze = createMaze(state.level);
  state.input?.clearBuffer();
  resetPositions();
}

function restartGame() {
  state.score = 0;
  state.level = 1;
  state.lives = SCORING.INITIAL_LIVES;
  state.paused = false;
  state.gameOver = false;
  state.levelClearMs = 0;
  state.maze = createMaze(1);
  state.input?.clearBuffer();
  resetPositions();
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

  if (state.levelClearMs > 0) {
    state.levelClearMs = Math.max(0, state.levelClearMs - dt * 1000);
    if (state.levelClearMs === 0) {
      advanceLevel();
    }
    return;
  }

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

  if (state.maze.getRemainingStandardPills() === 0) {
    state.levelClearMs = LEVEL_CLEAR_DURATION_MS;
    state.overdriveMs = 0;
    state.ghostComboIndex = 0;
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(false);
    }
    return;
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
  renderer.render(state);
  window.requestAnimationFrame(tick);
}

function onGameOverKeyDown(event) {
  if (!state.gameOver || event.repeat) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    restartGame();
  }
}

function onCanvasTap() {
  if (state.gameOver) {
    restartGame();
  }
}

function init() {
  if (!canvas || !ctx) return;
  syncCanvasSize();
  state.input = createInput(canvas, {
    onTogglePause: () => {
      if (state.gameOver || state.levelClearMs > 0) return;
      state.paused = !state.paused;
    },
  });
  updateHud();
  window.addEventListener('resize', syncCanvasSize);
  window.addEventListener('keydown', onGameOverKeyDown);
  canvas.addEventListener('click', onCanvasTap);
  window.requestAnimationFrame(tick);
}

init();
