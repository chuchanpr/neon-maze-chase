import { createAudioEngine } from './audio.js';
import {
  AUDIO,
  COLORS,
  FONT_PRESETS,
  GHOST_PALETTES,
  GLOW_LEVELS,
  GRID,
  SCORING,
  TIMINGS,
  UI_SCALES,
} from './config.js';
import { createGhostGang } from './entities/ghost.js';
import { createHero } from './entities/hero.js';
import { createInput } from './input.js';
import { createMaze, normalizeOddSize, PILL, TILE } from './maze.js';
import { createRenderer } from './renderer.js';
import {
  clearHighScore,
  hasSeenTutorial,
  loadHighScore,
  markTutorialSeen,
  saveHighScore,
} from './storage.js';
import {
  THEME_PRESETS,
  cloneThemeState,
  createDefaultThemeState,
  createThemeManager,
  evaluateThemeContrast,
  suggestAccessibleTextColor,
} from './theme.js';
import { renderThemePreview } from './theme-preview.js';

const MAX_MOBILE_GRID_DIM = 55;

const gameShell = document.querySelector('.game-shell');
const canvas = document.getElementById('game-canvas');
const stageEl = canvas?.parentElement ?? null;
const ctx = canvas?.getContext('2d') ?? null;
const renderer = createRenderer(ctx);

const hud = {
  score: document.getElementById('hud-score'),
  highScore: document.getElementById('hud-high-score'),
  newRecordBadge: document.getElementById('hud-new-record'),
  level: document.getElementById('hud-level'),
  levelBanner: document.getElementById('hud-level-banner'),
  lives: document.getElementById('hud-lives'),
  livesIcons: document.getElementById('hud-lives-icons'),
  gameStatus: document.getElementById('hud-game-status'),
  overdriveFill: document.getElementById('overdrive-fill'),
  overdriveTime: document.getElementById('hud-overdrive-time'),
  soundToggle: document.getElementById('btn-sound-toggle'),
  volumeSlider: document.getElementById('hud-volume'),
  restartBtn: document.getElementById('btn-restart'),
};

const helpUi = {
  openBtn: document.getElementById('btn-help'),
  modal: document.getElementById('help-modal'),
  closeBtn: document.getElementById('btn-help-close'),
  replayBtn: document.getElementById('btn-help-tutorial'),
};

const tutorialUi = {
  modal: document.getElementById('tutorial-modal'),
  badge: document.getElementById('tutorial-step-badge'),
  steps: Array.from(document.querySelectorAll('[data-tutorial-step]')),
  skipBtn: document.getElementById('btn-tutorial-skip'),
  nextBtn: document.getElementById('btn-tutorial-next'),
};

const prefsUi = {
  openBtn: document.getElementById('btn-prefs'),
  modal: document.getElementById('prefs-modal'),
  gridSelect: document.getElementById('pref-grid-size'),
  gridCustomOption: document.querySelector('#pref-grid-size option[value="custom"]'),
  gridCustomRow: document.getElementById('pref-grid-custom-row'),
  gridCustomInput: document.getElementById('pref-grid-custom'),
  livesSelect: document.getElementById('pref-starting-lives'),
  soundEnabled: document.getElementById('pref-sound-enabled'),
  soundVolume: document.getElementById('pref-sound-volume'),
  soundVolumeValue: document.getElementById('pref-sound-volume-value'),
  immunityPill: document.getElementById('pref-immunity-pill'),
  heroHouseImmunity: document.getElementById('pref-hero-house-immunity'),
  randomizePills: document.getElementById('pref-randomize-pills'),
  pauseLevelStartCheckbox: document.getElementById('pref-pause-level-start'),
  themeModeSelect: document.getElementById('pref-theme-mode'),
  themePresetSelect: document.getElementById('pref-theme-preset'),
  fontSelect: document.getElementById('pref-font-family'),
  colorBgInput: document.getElementById('pref-color-bg'),
  colorTextInput: document.getElementById('pref-color-text'),
  colorAccentInput: document.getElementById('pref-color-accent'),
  wallModeSelect: document.getElementById('pref-wall-mode'),
  colorWallInput: document.getElementById('pref-color-wall'),
  ghostPaletteSelect: document.getElementById('pref-ghost-palette'),
  glowSelect: document.getElementById('pref-glow-intensity'),
  animationSelect: document.getElementById('pref-animation-mode'),
  uiScaleSelect: document.getElementById('pref-ui-scale'),
  contrastStatus: document.getElementById('pref-contrast-status'),
  contrastBadge: document.getElementById('pref-contrast-badge'),
  contrastList: document.getElementById('pref-contrast-list'),
  contrastSuggestBtn: document.getElementById('btn-contrast-suggest'),
  themeResetBtn: document.getElementById('btn-theme-reset'),
  themePreview: document.querySelector('.theme-preview'),
  themePreviewCanvas: document.getElementById('theme-preview-canvas'),
  tabs: Array.from(document.querySelectorAll('.prefs-tab')),
  tabPanels: Array.from(document.querySelectorAll('.prefs-tab-panel')),
  clearBtn: document.getElementById('btn-clear-high-score'),
  status: document.getElementById('prefs-status'),
  resetBtn: document.getElementById('btn-prefs-reset'),
  cancelBtn: document.getElementById('btn-prefs-cancel'),
  applyBtn: document.getElementById('btn-prefs-apply'),
};

const DEFAULT_PREFS = Object.freeze({
  gridSize: GRID.COLS,
  startingLives: SCORING.INITIAL_LIVES,
  soundEnabled: AUDIO.DEFAULT_ENABLED,
  soundVolume: AUDIO.DEFAULT_VOLUME,
  immunityPillAffectsHouse: true,
  heroHouseImmunity: false,
  randomizePowerPills: false,
  pauseAtLevelStart: true,
  fontFamily: 'google-sans',
  ghostPalette: 'classic',
  glowIntensity: 'medium',
  animationMode: 'system',
  uiScale: 1,
});

const prefersReducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const prefs = { ...DEFAULT_PREFS };

const audio = createAudioEngine({
  enabled: prefs.soundEnabled,
  volume: prefs.soundVolume,
});

function randomRangeMs(minMs, maxMs) {
  return minMs + Math.random() * (maxMs - minMs);
}

function getOverdriveDurationMs(level) {
  return Math.max(
    TIMINGS.MIN_POWER_PILL_DURATION_MS,
    TIMINGS.POWER_PILL_DURATION_MS - Math.max(0, level - 1) * TIMINGS.POWER_PILL_LEVEL_STEP_MS
  );
}

function isMobileDevice() {
  return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 600;
}

function getMazeOptions() {
  const mobile = isMobileDevice();
  const baseSize = mobile && !GRID.PRESETS.includes(prefs.gridSize) ? GRID.COLS : prefs.gridSize;
  if (!mobile || !stageEl) {
    return {
      cols: baseSize,
      rows: baseSize,
      randomizePowerPills: prefs.randomizePowerPills,
    };
  }

  const rect = stageEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) {
    return {
      cols: baseSize,
      rows: baseSize,
      randomizePowerPills: prefs.randomizePowerPills,
    };
  }

  const isPortrait = rect.height >= rect.width;
  const ratio = isPortrait ? rect.height / rect.width : rect.width / rect.height;
  const scaled = normalizeOddSize(Math.round(baseSize * ratio), baseSize, MAX_MOBILE_GRID_DIM);
  return {
    cols: isPortrait ? baseSize : Math.max(baseSize, scaled),
    rows: isPortrait ? Math.max(baseSize, scaled) : baseSize,
    maxSize: MAX_MOBILE_GRID_DIM,
    randomizePowerPills: prefs.randomizePowerPills,
  };
}

const initialMaze = createMaze(1, undefined, getMazeOptions());

const COLLISION_RADIUS_TILES = 0.6;
const LEVEL_CLEAR_DURATION_MS = 1800;

const starPill = {
  active: false,
  x: 0,
  y: 0,
  remainingMs: 0,
  cooldownMs: randomRangeMs(TIMINGS.STAR_SPAWN_MIN_MS, TIMINGS.STAR_SPAWN_MAX_MS),
};

const lifePill = {
  active: false,
  x: 0,
  y: 0,
  remainingMs: 0,
  cooldownMs: randomRangeMs(TIMINGS.LIFE_SPAWN_MIN_MS, TIMINGS.LIFE_SPAWN_MAX_MS),
  spawnedThisLevel: false,
};

const slowdownPill = {
  active: false,
  x: 0,
  y: 0,
  remainingMs: 0,
  cooldownMs: randomRangeMs(TIMINGS.SLOWDOWN_SPAWN_MIN_MS, TIMINGS.SLOWDOWN_SPAWN_MAX_MS),
};

const state = {
  score: 0,
  highScore: loadHighScore(),
  level: 1,
  lives: prefs.startingLives,
  paused: prefs.pauseAtLevelStart,
  awaitingLevelStart: prefs.pauseAtLevelStart,
  heroResumeAnimMs: 0,
  gameOver: false,
  levelClearMs: 0,
  levelClearBonusLife: false,
  levelAnnounceMs: 0,
  newRecordThisRun: false,
  overdriveMs: 0,
  overdriveMaxMs: getOverdriveDurationMs(1),
  slowdownMs: 0,
  ghostComboIndex: 0,
  elapsedSec: 0,
  boardPx: GRID.LOGICAL_SIZE,
  boardWidth: GRID.LOGICAL_SIZE,
  boardHeight: GRID.LOGICAL_SIZE,
  maze: initialMaze,
  hero: createHero(initialMaze.heroSpawn),
  ghosts: createGhostGang(initialMaze.ghostHub),
  specialPills: { starRemainingMs: 0, lifeRemainingMs: 0, slowdownRemainingMs: 0 },
  heroHouseImmune: false,
  fontFamily: FONT_PRESETS['google-sans'],
  ghostPalette: GHOST_PALETTES.classic,
  glowIntensity: 'medium',
  reducedMotion: false,
  theme: null,
  input: null,
};

let lastRenderedScore = 0;
let lastRenderedLives = -1;
const LEVEL_ANNOUNCE_DURATION_MS = 2200;
const SVG_NS = 'http://www.w3.org/2000/svg';

let wasPausedBeforeModal = false;
let tutorialStep = 1;
let draftThemeState = null;
let draftPrefs = null;

function getDraftActiveScheme() {
  const mode = draftThemeState?.mode ?? themeManager.getState().mode;
  return themeManager.getActiveScheme(mode);
}

function getDraftResolvedTheme() {
  return draftThemeState ? themeManager.resolveForState(draftThemeState) : state.theme;
}

function getDraftGhostPalette() {
  const key = draftPrefs?.ghostPalette ?? prefs.ghostPalette;
  return GHOST_PALETTES[key] ?? GHOST_PALETTES.classic;
}

function getDraftGlowIntensity() {
  const level = draftPrefs?.glowIntensity ?? prefs.glowIntensity;
  return Object.hasOwn(GLOW_LEVELS, level) ? level : 'medium';
}

function getDraftFontStack() {
  const key = draftPrefs?.fontFamily ?? prefs.fontFamily;
  return FONT_PRESETS[key] ?? FONT_PRESETS.monospace;
}

function updateContrastStatus() {
  const resolved = getDraftResolvedTheme();
  if (!resolved || !prefsUi.contrastStatus || !prefsUi.contrastBadge) return;
  const wallStroke =
    resolved.wallColorMode === 'custom' && resolved.wallStroke
      ? resolved.wallStroke
      : COLORS.LEVEL_THEMES[0].wallStroke;
  const report = evaluateThemeContrast(resolved, {
    wallStroke,
    ghostPalette: getDraftGhostPalette(),
  });
  const mainItem = report.items.find((item) => item.id === 'mainText');
  const failingCount = report.items.filter((item) => !item.pass).length;

  prefsUi.contrastStatus.dataset.pass = report.pass ? 'true' : 'false';
  prefsUi.contrastBadge.textContent = report.pass
    ? `${mainItem.ratio.toFixed(1)}:1 · ALL 6 PASS`
    : `${mainItem.ratio.toFixed(1)}:1 · ${failingCount} LOW CONTRAST`;

  if (prefsUi.contrastList) {
    prefsUi.contrastList.replaceChildren();
    for (const item of report.items) {
      const row = document.createElement('div');
      row.className = 'contrast-item';
      row.dataset.pass = item.pass ? 'true' : 'false';

      const name = document.createElement('span');
      name.textContent = item.label;

      const val = document.createElement('span');
      val.className = 'contrast-item-val';
      val.textContent = `${item.ratio.toFixed(1)}:1 ${item.pass ? 'PASS' : 'LOW'}`;

      row.append(name, val);
      prefsUi.contrastList.appendChild(row);
    }
  }

  if (prefsUi.contrastSuggestBtn) {
    if (mainItem.pass) {
      prefsUi.contrastSuggestBtn.hidden = true;
      delete prefsUi.contrastSuggestBtn.dataset.suggested;
    } else {
      const suggested = suggestAccessibleTextColor(resolved.bg);
      prefsUi.contrastSuggestBtn.dataset.suggested = suggested;
      prefsUi.contrastSuggestBtn.textContent = `USE ${suggested.toUpperCase()}`;
      prefsUi.contrastSuggestBtn.hidden = false;
    }
  }
}

function syncThemeInputs() {
  const themeState = draftThemeState ?? themeManager.getState();
  const activeScheme = themeManager.getActiveScheme(themeState.mode);
  const activeColors = themeState.customColors[activeScheme];
  if (prefsUi.themeModeSelect) prefsUi.themeModeSelect.value = themeState.mode;
  if (prefsUi.themePresetSelect) prefsUi.themePresetSelect.value = themeState.preset;
  if (prefsUi.colorBgInput) prefsUi.colorBgInput.value = activeColors.bg;
  if (prefsUi.colorTextInput) prefsUi.colorTextInput.value = activeColors.text;
  if (prefsUi.colorAccentInput) prefsUi.colorAccentInput.value = activeColors.accent;
  if (prefsUi.wallModeSelect) prefsUi.wallModeSelect.value = themeState.wallColorMode;
  if (prefsUi.colorWallInput) {
    prefsUi.colorWallInput.value = themeState.wallCustomColor[activeScheme];
    prefsUi.colorWallInput.hidden = themeState.wallColorMode !== 'custom';
  }
  updateContrastStatus();
}

function updateThemePreview() {
  if (!isPrefsOpen() || !prefsUi.themePreviewCanvas) return;
  const draftTheme = getDraftResolvedTheme();
  const draftGlow = getDraftGlowIntensity();
  const draftPalette = getDraftGhostPalette();
  if (prefsUi.themePreview && draftTheme) {
    const previewStyle = prefsUi.themePreview.style;
    previewStyle.setProperty('--bg', draftTheme.bg);
    previewStyle.setProperty('--surface', draftTheme.surface);
    previewStyle.setProperty('--border', draftTheme.border);
    previewStyle.setProperty('--text', draftTheme.text);
    previewStyle.setProperty('--muted', draftTheme.muted);
    previewStyle.setProperty('--cyan', draftTheme.accent);
    previewStyle.setProperty('--btn-text', draftTheme.buttonText);
    previewStyle.setProperty('--font-family', getDraftFontStack());
    previewStyle.setProperty('--hud-yellow', draftPalette.hudYellow);
    previewStyle.setProperty('--hud-green', draftPalette.hudGreen);
    previewStyle.setProperty('--hud-blue', draftPalette.hudBlue);
    previewStyle.setProperty('--hud-red', draftPalette.hudRed);
    prefsUi.themePreview.dataset.glow = draftGlow;
  }
  renderThemePreview(prefsUi.themePreviewCanvas, draftTheme, {
    glowIntensity: draftGlow,
    ghostPalette: draftPalette,
  });
}

const themeManager = createThemeManager({
  onChange: (resolved) => {
    state.theme = resolved;
    if (isPrefsOpen()) {
      syncThemeInputs();
      updateThemePreview();
    }
  },
});
state.theme = themeManager.apply();

function isPrefsOpen() {
  return Boolean(prefsUi.modal && !prefsUi.modal.hidden);
}

function isHelpOpen() {
  return Boolean(helpUi.modal && !helpUi.modal.hidden);
}

function isTutorialOpen() {
  return Boolean(tutorialUi.modal && !tutorialUi.modal.hidden);
}

function isAnyModalOpen() {
  return isPrefsOpen() || isHelpOpen() || isTutorialOpen();
}

function resetSpecialPillsForLevel() {
  starPill.active = false;
  starPill.remainingMs = 0;
  starPill.cooldownMs = randomRangeMs(TIMINGS.STAR_SPAWN_MIN_MS, TIMINGS.STAR_SPAWN_MAX_MS);

  lifePill.active = false;
  lifePill.remainingMs = 0;
  lifePill.cooldownMs = randomRangeMs(TIMINGS.LIFE_SPAWN_MIN_MS, TIMINGS.LIFE_SPAWN_MAX_MS);
  lifePill.spawnedThisLevel = false;

  slowdownPill.active = false;
  slowdownPill.remainingMs = 0;
  slowdownPill.cooldownMs = randomRangeMs(
    TIMINGS.SLOWDOWN_SPAWN_MIN_MS,
    TIMINGS.SLOWDOWN_SPAWN_MAX_MS
  );

  state.specialPills.starRemainingMs = 0;
  state.specialPills.lifeRemainingMs = 0;
  state.specialPills.slowdownRemainingMs = 0;
}

function syncCanvasSize() {
  if (!canvas || !ctx) return;
  const rect = (stageEl ?? canvas).getBoundingClientRect();
  const cols = state.maze?.cols || GRID.COLS;
  const rows = state.maze?.rows || GRID.ROWS;
  const cell = Math.max(1, Math.min(rect.width / cols, rect.height / rows));
  const boardWidth = Math.max(1, Math.floor(cols * cell));
  const boardHeight = Math.max(1, Math.floor(rows * cell));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.floor(boardWidth * dpr);
  const targetH = Math.floor(boardHeight * dpr);

  canvas.style.width = `${boardWidth}px`;
  canvas.style.height = `${boardHeight}px`;

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.boardWidth = boardWidth;
  state.boardHeight = boardHeight;
  state.boardPx = Math.min(boardWidth, boardHeight);
}

function createHeartIcon() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '10');
  svg.setAttribute('height', '10');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'currentColor');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute(
    'd',
    'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z'
  );
  svg.appendChild(path);
  return svg;
}

function getGameStatusInfo() {
  if (state.gameOver) return { label: 'GAME OVER', tone: 'gameover' };
  if (state.levelClearMs > 0) return { label: 'LEVEL CLEARED', tone: 'cleared' };
  if (state.paused && state.awaitingLevelStart) return { label: 'READY', tone: 'ready' };
  if (state.paused) return { label: 'PAUSED', tone: 'paused' };
  return { label: 'PLAYING', tone: 'playing' };
}

function updateHud() {
  if (hud.score) {
    if (state.score > lastRenderedScore) {
      hud.score.classList.remove('is-popping');
      void hud.score.offsetWidth;
      hud.score.classList.add('is-popping');
    }
    lastRenderedScore = state.score;
    hud.score.textContent = String(state.score);
  }
  if (hud.highScore) hud.highScore.textContent = String(state.highScore);
  if (hud.newRecordBadge) hud.newRecordBadge.hidden = !state.newRecordThisRun;
  if (hud.level) hud.level.textContent = String(state.level);
  if (hud.levelBanner) {
    hud.levelBanner.hidden = state.levelAnnounceMs <= 0;
    if (state.levelAnnounceMs > 0) {
      hud.levelBanner.textContent = `LVL ${state.level}!`;
    }
  }

  const livesTone = state.lives <= 0 ? 'danger' : state.lives === 1 ? 'warn' : 'ok';
  if (hud.lives) {
    hud.lives.textContent = String(state.lives);
    hud.lives.dataset.tone = livesTone;
  }
  if (hud.livesIcons) {
    hud.livesIcons.dataset.tone = livesTone;
    if (state.lives !== lastRenderedLives) {
      lastRenderedLives = state.lives;
      hud.livesIcons.replaceChildren();
      const shown = Math.min(state.lives, 5);
      for (let i = 0; i < shown; i += 1) {
        hud.livesIcons.appendChild(createHeartIcon());
      }
      if (state.lives > 5) {
        const extra = document.createElement('span');
        extra.className = 'hud-lives-extra';
        extra.textContent = `+${state.lives - 5}`;
        hud.livesIcons.appendChild(extra);
      }
    }
  }

  if (hud.gameStatus) {
    const status = getGameStatusInfo();
    hud.gameStatus.textContent = status.label;
    hud.gameStatus.dataset.state = status.tone;
  }

  if (hud.overdriveFill) {
    const maxMs = Math.max(1, state.overdriveMaxMs);
    const ratio = Math.max(0, Math.min(1, state.overdriveMs / maxMs));
    hud.overdriveFill.style.width = `${(ratio * 100).toFixed(1)}%`;
    const isWarning = state.overdriveMs > 0 && state.overdriveMs <= TIMINGS.POWER_PILL_WARNING_MS;
    const flickerOff = isWarning && Math.floor(state.elapsedSec * 10) % 2 === 1;
    hud.overdriveFill.style.opacity = flickerOff ? '0.35' : '1';
  }

  if (hud.overdriveTime) {
    const active = state.overdriveMs > 0;
    hud.overdriveTime.dataset.active = active ? 'true' : 'false';
    hud.overdriveTime.textContent = active ? `${(state.overdriveMs / 1000).toFixed(1)}s` : '0.0s';
  }
}

function addScore(delta) {
  if (delta <= 0) return;
  state.score += delta;
  if (state.score > state.highScore) {
    state.highScore = saveHighScore(state.score);
    state.newRecordThisRun = true;
  }
}

function resetPositions() {
  state.overdriveMs = 0;
  state.slowdownMs = 0;
  state.ghostComboIndex = 0;
  state.heroHouseImmune = false;
  state.hero.reset(state.maze.heroSpawn);
  for (const ghost of state.ghosts) {
    ghost.respawn(state.maze.ghostHub);
  }
}

function resumeFromPause() {
  state.paused = false;
  state.awaitingLevelStart = false;
  state.heroResumeAnimMs = TIMINGS.HERO_RESUME_ANIM_MS;
}

function advanceLevel() {
  state.level += 1;
  state.levelClearBonusLife = false;
  state.levelAnnounceMs = LEVEL_ANNOUNCE_DURATION_MS;
  state.heroResumeAnimMs = 0;
  state.paused = prefs.pauseAtLevelStart;
  state.awaitingLevelStart = prefs.pauseAtLevelStart;
  state.overdriveMaxMs = getOverdriveDurationMs(state.level);
  state.maze = createMaze(state.level, undefined, getMazeOptions());
  syncCanvasSize();
  state.input?.clearBuffer();
  resetSpecialPillsForLevel();
  resetPositions();
}

function restartGame() {
  state.score = 0;
  lastRenderedScore = 0;
  state.newRecordThisRun = false;
  state.levelAnnounceMs = 0;
  state.level = 1;
  state.lives = prefs.startingLives;
  state.paused = prefs.pauseAtLevelStart;
  state.awaitingLevelStart = prefs.pauseAtLevelStart;
  state.heroResumeAnimMs = 0;
  state.gameOver = false;
  state.levelClearMs = 0;
  state.levelClearBonusLife = false;
  state.overdriveMaxMs = getOverdriveDurationMs(1);
  state.slowdownMs = 0;
  state.maze = createMaze(1, undefined, getMazeOptions());
  syncCanvasSize();
  state.input?.clearBuffer();
  resetSpecialPillsForLevel();
  resetPositions();
}

function isHeroInHouse() {
  const hx = Math.round(state.hero.x);
  const hy = Math.round(state.hero.y);
  return state.maze.grid[hy]?.[hx] === TILE.HUB;
}

function handleGhostCollisions() {
  const heroInHouse = isHeroInHouse();
  for (const ghost of state.ghosts) {
    const isHouseVulnerable =
      ghost.vulnerable && (ghost.mode === 'waiting' || ghost.mode === 'cooldown');
    if (ghost.mode !== 'active' && !isHouseVulnerable) continue;

    const dx = Math.abs(state.hero.x - ghost.x);
    const dy = Math.abs(state.hero.y - ghost.y);
    const wx = Math.min(dx, state.maze.cols - dx);
    const wy = Math.min(dy, state.maze.rows - dy);
    if (Math.hypot(wx, wy) >= COLLISION_RADIUS_TILES) continue;

    if (ghost.vulnerable) {
      const idx = Math.min(state.ghostComboIndex, SCORING.GHOST_COMBO.length - 1);
      addScore(SCORING.GHOST_COMBO[idx]);
      state.ghostComboIndex += 1;
      if (ghost.mode === 'active') {
        ghost.sendHome();
      } else {
        ghost.resetHouseCooldown();
      }
    } else if (prefs.heroHouseImmunity && heroInHouse) {
      continue;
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

function updateSpecialPills(dtMs) {
  if (starPill.active) {
    starPill.remainingMs = Math.max(0, starPill.remainingMs - dtMs);
    if (starPill.remainingMs === 0) {
      state.maze.clearPillAt(starPill.x, starPill.y, PILL.STAR);
      starPill.active = false;
      starPill.cooldownMs = randomRangeMs(TIMINGS.STAR_SPAWN_MIN_MS, TIMINGS.STAR_SPAWN_MAX_MS);
    }
  } else {
    starPill.cooldownMs = Math.max(0, starPill.cooldownMs - dtMs);
    if (starPill.cooldownMs === 0) {
      const pos = state.maze.placeSpecialPill(PILL.STAR);
      if (pos) {
        starPill.active = true;
        starPill.x = pos.x;
        starPill.y = pos.y;
        starPill.remainingMs = TIMINGS.SPECIAL_PILL_DURATION_MS;
      }
    }
  }

  if (lifePill.active) {
    lifePill.remainingMs = Math.max(0, lifePill.remainingMs - dtMs);
    if (lifePill.remainingMs === 0) {
      state.maze.clearPillAt(lifePill.x, lifePill.y, PILL.LIFE);
      lifePill.active = false;
    }
  } else if (!lifePill.spawnedThisLevel) {
    lifePill.cooldownMs = Math.max(0, lifePill.cooldownMs - dtMs);
    if (lifePill.cooldownMs === 0) {
      const pos = state.maze.placeSpecialPill(PILL.LIFE);
      if (pos) {
        lifePill.active = true;
        lifePill.spawnedThisLevel = true;
        lifePill.x = pos.x;
        lifePill.y = pos.y;
        lifePill.remainingMs = TIMINGS.SPECIAL_PILL_DURATION_MS;
      }
    }
  }

  if (slowdownPill.active) {
    slowdownPill.remainingMs = Math.max(0, slowdownPill.remainingMs - dtMs);
    if (slowdownPill.remainingMs === 0) {
      state.maze.clearPillAt(slowdownPill.x, slowdownPill.y, PILL.SLOWDOWN);
      slowdownPill.active = false;
      slowdownPill.cooldownMs = randomRangeMs(
        TIMINGS.SLOWDOWN_SPAWN_MIN_MS,
        TIMINGS.SLOWDOWN_SPAWN_MAX_MS
      );
    }
  } else {
    slowdownPill.cooldownMs = Math.max(0, slowdownPill.cooldownMs - dtMs);
    if (slowdownPill.cooldownMs === 0) {
      const pos = state.maze.placeSpecialPill(PILL.SLOWDOWN);
      if (pos) {
        slowdownPill.active = true;
        slowdownPill.x = pos.x;
        slowdownPill.y = pos.y;
        slowdownPill.remainingMs = TIMINGS.SPECIAL_PILL_DURATION_MS;
      }
    }
  }

  state.specialPills.starRemainingMs = starPill.active ? starPill.remainingMs : 0;
  state.specialPills.lifeRemainingMs = lifePill.active ? lifePill.remainingMs : 0;
  state.specialPills.slowdownRemainingMs = slowdownPill.active ? slowdownPill.remainingMs : 0;
}

function update(dt) {
  if (state.paused || state.gameOver) return;

  const dtMs = dt * 1000;
  if (state.heroResumeAnimMs > 0) {
    state.heroResumeAnimMs = Math.max(0, state.heroResumeAnimMs - dtMs);
  }

  if (state.levelClearMs > 0) {
    state.levelClearMs = Math.max(0, state.levelClearMs - dtMs);
    if (state.levelClearMs === 0) {
      advanceLevel();
    }
    return;
  }

  if (state.overdriveMs > 0) {
    state.overdriveMs = Math.max(0, state.overdriveMs - dtMs);
    if (state.overdriveMs === 0) {
      state.ghostComboIndex = 0;
      for (const ghost of state.ghosts) {
        ghost.setVulnerable(false);
      }
    }
  }
  if (state.slowdownMs > 0) {
    state.slowdownMs = Math.max(0, state.slowdownMs - dtMs);
  }

  updateSpecialPills(dtMs);

  const bufferedDir = state.input?.getBufferedDirection() ?? null;
  const result = state.hero.update(dt, state.maze, bufferedDir);

  if (result.consumedBuffer) {
    state.input?.clearBuffer();
  }
  if (result.scoreDelta > 0) {
    addScore(result.scoreDelta);
  }
  if (result.consumedPill !== PILL.NONE) {
    if (result.consumedPill === PILL.STANDARD) {
      audio.playStandardPill();
    } else {
      audio.playSpecialPill();
    }
  }
  if (result.consumedPill === PILL.STAR) {
    starPill.active = false;
    starPill.remainingMs = 0;
    starPill.cooldownMs = randomRangeMs(TIMINGS.STAR_SPAWN_MIN_MS, TIMINGS.STAR_SPAWN_MAX_MS);
    state.specialPills.starRemainingMs = 0;
  }
  if (result.consumedPill === PILL.LIFE) {
    lifePill.active = false;
    lifePill.remainingMs = 0;
    state.specialPills.lifeRemainingMs = 0;
  }
  if (result.consumedPill === PILL.SLOWDOWN) {
    slowdownPill.active = false;
    slowdownPill.remainingMs = 0;
    slowdownPill.cooldownMs = randomRangeMs(
      TIMINGS.SLOWDOWN_SPAWN_MIN_MS,
      TIMINGS.SLOWDOWN_SPAWN_MAX_MS
    );
    state.specialPills.slowdownRemainingMs = 0;
  }
  if (result.extraLife) {
    state.lives = Math.min(SCORING.MAX_LIVES, state.lives + 1);
  }
  if (result.activatedSlowdown) {
    state.slowdownMs = TIMINGS.SLOWDOWN_DURATION_MS;
  }
  if (result.activatedOverdrive) {
    const durationMs = getOverdriveDurationMs(state.level);
    if (state.overdriveMs > 0) {
      state.overdriveMs += durationMs;
    } else {
      state.overdriveMs = durationMs;
      state.ghostComboIndex = 0;
    }
    state.overdriveMaxMs = state.overdriveMs;
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(true, { includeHouse: prefs.immunityPillAffectsHouse });
    }
  }

  if (state.maze.getRemainingStandardPills() === 0) {
    state.levelClearMs = LEVEL_CLEAR_DURATION_MS;
    state.levelClearBonusLife = false;
    if (state.level >= 2 && state.level % 2 === 0 && state.lives < SCORING.MAX_LIVES) {
      state.lives += 1;
      state.levelClearBonusLife = true;
    }
    state.overdriveMs = 0;
    state.slowdownMs = 0;
    state.ghostComboIndex = 0;
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(false);
    }
    return;
  }

  const cipher = state.ghosts[0];
  const slowdownActive = state.slowdownMs > 0;
  for (const ghost of state.ghosts) {
    ghost.update(dt, state.maze, state.hero, cipher, state.level, { slowdownActive });
  }

  state.heroHouseImmune = prefs.heroHouseImmunity && isHeroInHouse();
  handleGhostCollisions();
}

let lastTimestamp = null;

function tick(timestamp) {
  const dt = lastTimestamp !== null
    ? Math.min((timestamp - lastTimestamp) / 1000, TIMINGS.MAX_DT_SEC)
    : 0;
  lastTimestamp = timestamp;
  state.elapsedSec += dt;
  if (state.levelAnnounceMs > 0) {
    state.levelAnnounceMs = Math.max(0, state.levelAnnounceMs - dt * 1000);
  }

  update(dt);
  updateHud();
  renderer.render(state);
  window.requestAnimationFrame(tick);
}

function setToggleState(button, enabled) {
  if (!button) return;
  const isOn = Boolean(enabled);
  button.setAttribute('aria-checked', String(isOn));
  button.textContent = isOn ? 'ON' : 'OFF';
}

function getToggleState(button) {
  return button?.getAttribute('aria-checked') === 'true';
}

function onToggleButtonClick(event) {
  const button = event.currentTarget;
  setToggleState(button, !getToggleState(button));
}

function syncAudioUi() {
  const volumePct = Math.round(prefs.soundVolume * 100);
  if (hud.soundToggle) {
    hud.soundToggle.setAttribute('aria-pressed', String(prefs.soundEnabled));
    hud.soundToggle.setAttribute('aria-label', prefs.soundEnabled ? 'Mute sound' : 'Unmute sound');
  }
  if (hud.volumeSlider) {
    hud.volumeSlider.value = String(volumePct);
  }
  setToggleState(prefsUi.soundEnabled, prefs.soundEnabled);
  if (prefsUi.soundVolume) {
    prefsUi.soundVolume.value = String(volumePct);
  }
  if (prefsUi.soundVolumeValue) {
    prefsUi.soundVolumeValue.textContent = `${volumePct}%`;
  }
}

function onHudSoundToggle() {
  audio.unlock();
  prefs.soundEnabled = !prefs.soundEnabled;
  audio.setEnabled(prefs.soundEnabled);
  syncAudioUi();
}

function onHudVolumeInput() {
  if (!hud.volumeSlider) return;
  audio.unlock();
  prefs.soundVolume = Number(hud.volumeSlider.value) / 100;
  audio.setVolume(prefs.soundVolume);
  syncAudioUi();
}

function onModalVolumeInput() {
  if (!prefsUi.soundVolume || !prefsUi.soundVolumeValue) return;
  prefsUi.soundVolumeValue.textContent = `${prefsUi.soundVolume.value}%`;
}

function syncCustomGridVisibility(isCustom) {
  if (prefsUi.gridCustomRow) {
    prefsUi.gridCustomRow.hidden = !isCustom;
  }
}

function syncPrefsModalInputs() {
  const sourcePrefs = draftPrefs ?? prefs;
  const mobile = isMobileDevice();
  if (mobile && !GRID.PRESETS.includes(sourcePrefs.gridSize)) {
    sourcePrefs.gridSize = GRID.COLS;
  }
  if (prefsUi.gridCustomOption && prefsUi.gridSelect) {
    if (mobile) {
      prefsUi.gridCustomOption.remove();
    } else if (!prefsUi.gridCustomOption.isConnected) {
      prefsUi.gridSelect.appendChild(prefsUi.gridCustomOption);
    }
  }

  const isPreset = GRID.PRESETS.includes(sourcePrefs.gridSize);
  if (prefsUi.gridSelect) {
    prefsUi.gridSelect.value = isPreset || mobile ? String(sourcePrefs.gridSize) : 'custom';
  }
  if (prefsUi.gridCustomInput) {
    prefsUi.gridCustomInput.value = String(sourcePrefs.gridSize);
  }
  syncCustomGridVisibility(!mobile && !isPreset);
  if (prefsUi.livesSelect) prefsUi.livesSelect.value = String(sourcePrefs.startingLives);
  setToggleState(prefsUi.soundEnabled, sourcePrefs.soundEnabled);
  const volumePct = Math.round(sourcePrefs.soundVolume * 100);
  if (prefsUi.soundVolume) prefsUi.soundVolume.value = String(volumePct);
  if (prefsUi.soundVolumeValue) prefsUi.soundVolumeValue.textContent = `${volumePct}%`;
  setToggleState(prefsUi.immunityPill, sourcePrefs.immunityPillAffectsHouse);
  setToggleState(prefsUi.heroHouseImmunity, sourcePrefs.heroHouseImmunity);
  setToggleState(prefsUi.randomizePills, sourcePrefs.randomizePowerPills);
  setToggleState(prefsUi.pauseLevelStartCheckbox, sourcePrefs.pauseAtLevelStart);
  if (prefsUi.fontSelect) prefsUi.fontSelect.value = sourcePrefs.fontFamily;
  if (prefsUi.ghostPaletteSelect) prefsUi.ghostPaletteSelect.value = sourcePrefs.ghostPalette;
  if (prefsUi.glowSelect) prefsUi.glowSelect.value = sourcePrefs.glowIntensity;
  if (prefsUi.animationSelect) prefsUi.animationSelect.value = sourcePrefs.animationMode;
  if (prefsUi.uiScaleSelect) prefsUi.uiScaleSelect.value = String(sourcePrefs.uiScale);
  syncThemeInputs();
  syncApplyButtonLabel();
}

function readDraftGridSize() {
  if (!isMobileDevice() && prefsUi.gridSelect?.value === 'custom') {
    const rawText = prefsUi.gridCustomInput?.value?.trim() ?? '';
    const rawCustom = rawText !== '' ? Number(rawText) : NaN;
    return normalizeOddSize(rawCustom, draftPrefs?.gridSize ?? prefs.gridSize);
  }
  const chosenGrid = Number(prefsUi.gridSelect?.value);
  return GRID.PRESETS.includes(chosenGrid) ? chosenGrid : prefs.gridSize;
}

function readDraftStartingLives() {
  const chosenLives = Number(prefsUi.livesSelect?.value);
  if (
    Number.isInteger(chosenLives) &&
    chosenLives >= SCORING.MIN_LIVES &&
    chosenLives <= SCORING.MAX_START_LIVES
  ) {
    return chosenLives;
  }
  return prefs.startingLives;
}

function doesDraftRequireRestart() {
  if (!isPrefsOpen()) return false;
  const nextGridSize = readDraftGridSize();
  const nextLives = readDraftStartingLives();
  const nextRandomize = prefsUi.randomizePills
    ? getToggleState(prefsUi.randomizePills)
    : prefs.randomizePowerPills;
  return (
    nextGridSize !== prefs.gridSize ||
    nextLives !== prefs.startingLives ||
    nextRandomize !== prefs.randomizePowerPills
  );
}

function syncApplyButtonLabel() {
  if (!prefsUi.applyBtn) return;
  prefsUi.applyBtn.textContent = doesDraftRequireRestart() ? 'APPLY & RESTART' : 'APPLY SETTINGS';
}

function activatePrefsTab(tabId) {
  for (const tab of prefsUi.tabs) {
    const selected = tab.id === tabId;
    tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    tab.tabIndex = selected ? 0 : -1;
  }
  for (const panel of prefsUi.tabPanels) {
    panel.hidden = panel.getAttribute('aria-labelledby') !== tabId;
  }
  if (tabId === 'tab-appearance') {
    updateThemePreview();
  }
}

function openPrefsModal() {
  if (!prefsUi.modal) return;
  wasPausedBeforeModal = state.paused;
  if (!state.gameOver) state.paused = true;
  draftThemeState = cloneThemeState(themeManager.getState());
  draftPrefs = { ...prefs };
  if (prefsUi.status) prefsUi.status.textContent = '';
  prefsUi.modal.hidden = false;
  activatePrefsTab('tab-appearance');
  syncPrefsModalInputs();
  updateThemePreview();
}

function onGridSelectChange() {
  const isCustom = !isMobileDevice() && prefsUi.gridSelect?.value === 'custom';
  syncCustomGridVisibility(isCustom);
  if (isCustom && prefsUi.gridCustomInput) {
    if (!prefsUi.gridCustomInput.value) {
      prefsUi.gridCustomInput.value = String(draftPrefs?.gridSize ?? prefs.gridSize);
    }
    prefsUi.gridCustomInput.focus();
  }
  syncApplyButtonLabel();
}

function closePrefsModal() {
  if (!prefsUi.modal || prefsUi.modal.hidden) return;
  draftThemeState = null;
  draftPrefs = null;
  prefsUi.modal.hidden = true;
  if (!state.gameOver) state.paused = wasPausedBeforeModal;
}

function openHelpModal() {
  if (!helpUi.modal) return;
  wasPausedBeforeModal = state.paused;
  if (!state.gameOver) state.paused = true;
  helpUi.modal.hidden = false;
}

function closeHelpModal() {
  if (!helpUi.modal || helpUi.modal.hidden) return;
  helpUi.modal.hidden = true;
  if (!state.gameOver) state.paused = wasPausedBeforeModal;
}

function toggleHelpModal() {
  if (isHelpOpen()) closeHelpModal();
  else openHelpModal();
}

function renderTutorialStep() {
  const total = Math.max(1, tutorialUi.steps.length);
  for (const el of tutorialUi.steps) {
    el.hidden = Number(el.dataset.tutorialStep) !== tutorialStep;
  }
  if (tutorialUi.badge) {
    tutorialUi.badge.textContent = `${tutorialStep} / ${total}`;
  }
  if (tutorialUi.nextBtn) {
    tutorialUi.nextBtn.textContent = tutorialStep >= total ? 'START PLAYING' : 'NEXT';
  }
}

function openTutorialModal({ preservePauseState = true } = {}) {
  if (!tutorialUi.modal) return;
  if (preservePauseState) {
    wasPausedBeforeModal = state.paused;
  }
  if (!state.gameOver) state.paused = true;
  tutorialStep = 1;
  renderTutorialStep();
  tutorialUi.modal.hidden = false;
}

function closeTutorialModal({ markSeen = true } = {}) {
  if (!tutorialUi.modal || tutorialUi.modal.hidden) return;
  tutorialUi.modal.hidden = true;
  if (markSeen) markTutorialSeen();
  if (!state.gameOver) state.paused = wasPausedBeforeModal;
}

function advanceTutorialStep() {
  if (tutorialStep >= tutorialUi.steps.length) {
    closeTutorialModal({ markSeen: true });
    return;
  }
  tutorialStep += 1;
  renderTutorialStep();
}

function applyPrefs() {
  const needsRestart = doesDraftRequireRestart();
  prefs.gridSize = readDraftGridSize();
  prefs.startingLives = readDraftStartingLives();
  if (prefsUi.soundEnabled) {
    prefs.soundEnabled = getToggleState(prefsUi.soundEnabled);
    audio.setEnabled(prefs.soundEnabled);
  }
  if (prefsUi.soundVolume) {
    prefs.soundVolume = Number(prefsUi.soundVolume.value) / 100;
    audio.setVolume(prefs.soundVolume);
  }
  if (prefsUi.immunityPill) {
    prefs.immunityPillAffectsHouse = getToggleState(prefsUi.immunityPill);
  }
  if (prefsUi.heroHouseImmunity) {
    prefs.heroHouseImmunity = getToggleState(prefsUi.heroHouseImmunity);
  }
  if (prefsUi.randomizePills) {
    prefs.randomizePowerPills = getToggleState(prefsUi.randomizePills);
  }
  if (prefsUi.pauseLevelStartCheckbox) {
    prefs.pauseAtLevelStart = getToggleState(prefsUi.pauseLevelStartCheckbox);
  }
  if (draftThemeState) {
    themeManager.setState(draftThemeState);
  }
  if (prefsUi.fontSelect) {
    applyFontFamily(prefsUi.fontSelect.value);
  }
  if (prefsUi.ghostPaletteSelect) applyGhostPalette(prefsUi.ghostPaletteSelect.value);
  if (prefsUi.glowSelect) applyGlowIntensity(prefsUi.glowSelect.value);
  if (prefsUi.animationSelect) applyAnimationMode(prefsUi.animationSelect.value);
  if (prefsUi.uiScaleSelect) applyUiScale(prefsUi.uiScaleSelect.value);
  syncAudioUi();
  draftThemeState = null;
  draftPrefs = null;
  if (prefsUi.modal) prefsUi.modal.hidden = true;
  if (needsRestart) {
    restartGame();
  } else if (!state.gameOver) {
    state.paused = wasPausedBeforeModal;
  }
}

function applyFontFamily(key) {
  const stack = FONT_PRESETS[key] ?? FONT_PRESETS.monospace;
  prefs.fontFamily = FONT_PRESETS[key] ? key : 'monospace';
  state.fontFamily = stack;
  document.documentElement.style.setProperty('--font-family', stack);
}

function applyGhostPalette(key) {
  const palette = GHOST_PALETTES[key] ?? GHOST_PALETTES.classic;
  prefs.ghostPalette = GHOST_PALETTES[key] ? key : 'classic';
  state.ghostPalette = palette;
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--hud-yellow', palette.hudYellow);
  rootStyle.setProperty('--hud-green', palette.hudGreen);
  rootStyle.setProperty('--hud-blue', palette.hudBlue);
  rootStyle.setProperty('--hud-red', palette.hudRed);
}

function applyGlowIntensity(level) {
  const valid = Object.hasOwn(GLOW_LEVELS, level) ? level : 'medium';
  prefs.glowIntensity = valid;
  state.glowIntensity = valid;
  document.documentElement.dataset.glow = valid;
}

function resolveReducedMotion(mode) {
  if (mode === 'reduced') return true;
  if (mode === 'full') return false;
  return prefersReducedMotionQuery.matches;
}

function applyAnimationMode(mode) {
  const valid = mode === 'full' || mode === 'reduced' ? mode : 'system';
  prefs.animationMode = valid;
  const reduced = resolveReducedMotion(valid);
  state.reducedMotion = reduced;
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full';
}

function applyUiScale(scaleVal) {
  const parsed = Number(scaleVal);
  const valid = UI_SCALES.includes(parsed) ? parsed : 1;
  prefs.uiScale = valid;
  document.documentElement.style.setProperty('--ui-scale', String(valid));
  syncCanvasSize();
}

function resetThemeToDefault({ silent = false } = {}) {
  draftThemeState = createDefaultThemeState();
  if (draftPrefs) {
    draftPrefs.fontFamily = DEFAULT_PREFS.fontFamily;
    draftPrefs.ghostPalette = DEFAULT_PREFS.ghostPalette;
    draftPrefs.glowIntensity = DEFAULT_PREFS.glowIntensity;
    draftPrefs.animationMode = DEFAULT_PREFS.animationMode;
    draftPrefs.uiScale = DEFAULT_PREFS.uiScale;
  }
  if (prefsUi.fontSelect) prefsUi.fontSelect.value = DEFAULT_PREFS.fontFamily;
  if (prefsUi.ghostPaletteSelect) prefsUi.ghostPaletteSelect.value = DEFAULT_PREFS.ghostPalette;
  if (prefsUi.glowSelect) prefsUi.glowSelect.value = DEFAULT_PREFS.glowIntensity;
  if (prefsUi.animationSelect) prefsUi.animationSelect.value = DEFAULT_PREFS.animationMode;
  if (prefsUi.uiScaleSelect) prefsUi.uiScaleSelect.value = String(DEFAULT_PREFS.uiScale);
  syncThemeInputs();
  updateThemePreview();
  if (!silent && prefsUi.status) {
    prefsUi.status.textContent = 'Theme reset in preview (click Apply to save)';
  }
}

function resetPrefsToDefault() {
  draftPrefs = { ...DEFAULT_PREFS };
  resetThemeToDefault({ silent: true });
  syncPrefsModalInputs();
  updateThemePreview();
  if (prefsUi.status) prefsUi.status.textContent = 'Defaults restored in preview (high score kept)';
}

function onFontFamilyChange() {
  if (draftPrefs && prefsUi.fontSelect) {
    draftPrefs.fontFamily = prefsUi.fontSelect.value;
    updateThemePreview();
  }
}

function onThemeModeChange() {
  const mode = prefsUi.themeModeSelect?.value;
  if (!draftThemeState || (mode !== 'system' && mode !== 'dark' && mode !== 'light')) return;
  draftThemeState.mode = mode;
  syncThemeInputs();
  updateThemePreview();
}

function onThemePresetChange() {
  const preset = prefsUi.themePresetSelect?.value;
  if (!draftThemeState || (preset !== 'custom' && !THEME_PRESETS[preset])) return;
  draftThemeState.preset = preset;
  if (preset !== 'custom') {
    const entry = THEME_PRESETS[preset];
    draftThemeState.customColors.dark = { bg: entry.dark.bg, text: entry.dark.text, accent: entry.dark.accent };
    draftThemeState.customColors.light = { bg: entry.light.bg, text: entry.light.text, accent: entry.light.accent };
  }
  syncThemeInputs();
  updateThemePreview();
}

function onCustomColorInput() {
  if (!draftThemeState) return;
  const scheme = getDraftActiveScheme();
  const bg = prefsUi.colorBgInput?.value;
  const text = prefsUi.colorTextInput?.value;
  const accent = prefsUi.colorAccentInput?.value;
  if (bg || text) draftThemeState.preset = 'custom';
  if (bg) draftThemeState.customColors[scheme].bg = bg;
  if (text) draftThemeState.customColors[scheme].text = text;
  if (accent) draftThemeState.customColors[scheme].accent = accent;
  syncThemeInputs();
  updateThemePreview();
}

function onWallColorChange() {
  if (!draftThemeState) return;
  const mode = prefsUi.wallModeSelect?.value;
  const color = prefsUi.colorWallInput?.value;
  if (mode === 'auto' || mode === 'custom') {
    draftThemeState.wallColorMode = mode;
  }
  if (color) {
    draftThemeState.wallCustomColor[getDraftActiveScheme()] = color;
  }
  syncThemeInputs();
  updateThemePreview();
}

function onContrastSuggest() {
  const suggested = prefsUi.contrastSuggestBtn?.dataset.suggested;
  if (!suggested || !draftThemeState) return;
  const scheme = getDraftActiveScheme();
  draftThemeState.preset = 'custom';
  draftThemeState.customColors[scheme].text = suggested;
  syncThemeInputs();
  updateThemePreview();
}

function onClearHighScore() {
  clearHighScore();
  state.highScore = 0;
  state.newRecordThisRun = false;
  updateHud();
  if (prefsUi.status) prefsUi.status.textContent = 'High score cleared';
}

function isTypingInInput(target) {
  if (!target || typeof target.closest !== 'function') return false;
  if (target.isContentEditable) return true;
  if (target.closest('textarea, select')) return true;
  const input = target.closest('input');
  return Boolean(input && input.type !== 'range');
}

function togglePrefsModal() {
  if (isPrefsOpen()) closePrefsModal();
  else openPrefsModal();
}

function onGlobalKeyDown(event) {
  audio.unlock();
  if (event.repeat || event.altKey) return;

  const key = event.key.toLowerCase();
  const hasPrimaryModifier = event.ctrlKey || event.metaKey;

  if (event.key === 'Escape' && !hasPrimaryModifier) {
    if (isTutorialOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeTutorialModal({ markSeen: true });
      return;
    }
    if (isHelpOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeHelpModal();
      return;
    }
    if (isPrefsOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closePrefsModal();
      return;
    }
  }

  if (isTypingInInput(event.target)) return;

  if (event.key === 'Escape' && !hasPrimaryModifier) {
    if (state.gameOver || state.levelClearMs > 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (state.paused) {
      resumeFromPause();
    } else {
      state.paused = true;
    }
    return;
  }

  if (event.key === '?' && !hasPrimaryModifier) {
    if (isPrefsOpen() || isTutorialOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleHelpModal();
    return;
  }

  if (key === 'o' && !hasPrimaryModifier) {
    if (isHelpOpen() || isTutorialOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    togglePrefsModal();
    return;
  }

  if (key === 'r' && !hasPrimaryModifier) {
    if (isAnyModalOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    restartGame();
    return;
  }

  if (hasPrimaryModifier || isAnyModalOpen() || !state.gameOver) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    restartGame();
  }
}

function onCanvasTap() {
  audio.unlock();
  if (isAnyModalOpen() || state.levelClearMs > 0) return;
  if (state.input?.wasRecentSwipe()) return;
  if (state.gameOver) {
    restartGame();
    return;
  }
  if (state.paused) {
    resumeFromPause();
  } else {
    state.paused = true;
  }
}

function init() {
  if (!canvas || !ctx) return;
  syncCanvasSize();
  window.addEventListener('keydown', onGlobalKeyDown);
  state.input = createInput(gameShell ?? canvas, {
    onTogglePause: () => {
      if (state.gameOver || state.levelClearMs > 0 || isAnyModalOpen()) return;
      if (state.paused) {
        resumeFromPause();
      } else {
        state.paused = true;
      }
    },
    onConfirmStart: () => {
      if (state.paused && !state.gameOver && state.levelClearMs === 0 && !isAnyModalOpen()) {
        resumeFromPause();
      }
    },
    onDirectionInput: () => {
      if (state.awaitingLevelStart && !state.gameOver && state.levelClearMs === 0 && !isAnyModalOpen()) {
        resumeFromPause();
      }
    },
    isBlocked: isAnyModalOpen,
  });
  updateHud();
  syncAudioUi();
  applyFontFamily(prefs.fontFamily);
  applyGhostPalette(prefs.ghostPalette);
  applyGlowIntensity(prefs.glowIntensity);
  applyAnimationMode(prefs.animationMode);
  prefersReducedMotionQuery.addEventListener('change', () => {
    if (prefs.animationMode === 'system') applyAnimationMode('system');
  });
  applyUiScale(prefs.uiScale);
  window.addEventListener('resize', () => {
    syncCanvasSize();
    updateThemePreview();
  });
  canvas.addEventListener('click', onCanvasTap);
  hud.soundToggle?.addEventListener('click', onHudSoundToggle);
  hud.volumeSlider?.addEventListener('input', onHudVolumeInput);
  hud.restartBtn?.addEventListener('click', restartGame);
  helpUi.openBtn?.addEventListener('click', openHelpModal);
  helpUi.closeBtn?.addEventListener('click', closeHelpModal);
  helpUi.modal?.addEventListener('click', (event) => {
    if (event.target === helpUi.modal) closeHelpModal();
  });
  helpUi.replayBtn?.addEventListener('click', () => {
    if (helpUi.modal) helpUi.modal.hidden = true;
    openTutorialModal({ preservePauseState: false });
  });
  tutorialUi.skipBtn?.addEventListener('click', () => closeTutorialModal({ markSeen: true }));
  tutorialUi.nextBtn?.addEventListener('click', advanceTutorialStep);
  prefsUi.openBtn?.addEventListener('click', openPrefsModal);
  prefsUi.tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activatePrefsTab(tab.id));
    tab.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') {
        return;
      }
      event.preventDefault();
      let nextIdx = index;
      if (event.key === 'ArrowRight') nextIdx = (index + 1) % prefsUi.tabs.length;
      else if (event.key === 'ArrowLeft') nextIdx = (index - 1 + prefsUi.tabs.length) % prefsUi.tabs.length;
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = prefsUi.tabs.length - 1;
      const nextTab = prefsUi.tabs[nextIdx];
      if (nextTab) {
        activatePrefsTab(nextTab.id);
        nextTab.focus();
      }
    });
  });
  prefsUi.gridSelect?.addEventListener('change', onGridSelectChange);
  prefsUi.gridCustomInput?.addEventListener('input', syncApplyButtonLabel);
  prefsUi.livesSelect?.addEventListener('change', syncApplyButtonLabel);
  prefsUi.soundEnabled?.addEventListener('click', onToggleButtonClick);
  prefsUi.soundVolume?.addEventListener('input', onModalVolumeInput);
  prefsUi.immunityPill?.addEventListener('click', onToggleButtonClick);
  prefsUi.heroHouseImmunity?.addEventListener('click', onToggleButtonClick);
  prefsUi.randomizePills?.addEventListener('click', (event) => {
    onToggleButtonClick(event);
    syncApplyButtonLabel();
  });
  prefsUi.pauseLevelStartCheckbox?.addEventListener('click', onToggleButtonClick);
  prefsUi.themeModeSelect?.addEventListener('change', onThemeModeChange);
  prefsUi.themePresetSelect?.addEventListener('change', onThemePresetChange);
  prefsUi.fontSelect?.addEventListener('change', onFontFamilyChange);
  prefsUi.colorBgInput?.addEventListener('input', onCustomColorInput);
  prefsUi.colorTextInput?.addEventListener('input', onCustomColorInput);
  prefsUi.colorAccentInput?.addEventListener('input', onCustomColorInput);
  prefsUi.wallModeSelect?.addEventListener('change', onWallColorChange);
  prefsUi.colorWallInput?.addEventListener('input', onWallColorChange);
  prefsUi.ghostPaletteSelect?.addEventListener('change', () => {
    if (draftPrefs && prefsUi.ghostPaletteSelect) {
      draftPrefs.ghostPalette = prefsUi.ghostPaletteSelect.value;
      updateContrastStatus();
      updateThemePreview();
    }
  });
  prefsUi.glowSelect?.addEventListener('change', () => {
    if (draftPrefs && prefsUi.glowSelect) {
      draftPrefs.glowIntensity = prefsUi.glowSelect.value;
      updateThemePreview();
    }
  });
  prefsUi.animationSelect?.addEventListener('change', () => {
    if (draftPrefs && prefsUi.animationSelect) {
      draftPrefs.animationMode = prefsUi.animationSelect.value;
    }
  });
  prefsUi.uiScaleSelect?.addEventListener('change', () => {
    if (draftPrefs && prefsUi.uiScaleSelect) {
      draftPrefs.uiScale = Number(prefsUi.uiScaleSelect.value);
    }
  });
  prefsUi.contrastSuggestBtn?.addEventListener('click', onContrastSuggest);
  prefsUi.themeResetBtn?.addEventListener('click', () => resetThemeToDefault());
  prefsUi.resetBtn?.addEventListener('click', resetPrefsToDefault);
  prefsUi.cancelBtn?.addEventListener('click', closePrefsModal);
  prefsUi.applyBtn?.addEventListener('click', applyPrefs);
  prefsUi.clearBtn?.addEventListener('click', onClearHighScore);
  if (!hasSeenTutorial()) {
    openTutorialModal();
  }
  window.requestAnimationFrame(tick);
}

init();
