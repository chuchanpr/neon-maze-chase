import { createAudioEngine } from './audio.js';
import {
  ACCESSIBILITY_PRESETS,
  AUDIO,
  COLORS,
  DEFAULT_KEYBINDS,
  DIFFICULTY_PRESETS,
  DPAD_POSITIONS,
  DPAD_SIZES,
  FONT_PRESETS,
  GAMEPAD_BUTTON_LABELS,
  GHOST_PALETTES,
  GHOST_STYLES,
  GLOW_LEVELS,
  GRID,
  SCORING,
  STARTING_LEVELS,
  STORAGE,
  TIMINGS,
  UI_SCALES,
} from './config.js';
import { createGhostGang } from './entities/ghost.js';
import { createHero } from './entities/hero.js';
import { createInput, shouldYieldKeyToFocusedControl } from './input.js';
import { createMaze, normalizeOddSize, PILL, TILE } from './maze.js';
import { createRenderer } from './renderer.js';
import {
  buildCanvasStatusText,
  createScreenReaderFeedback,
  formatDirectionsList,
} from './sr-feedback.js';
import {
  clearHighScore,
  clearStats,
  hasSeenTutorial,
  loadHighScore,
  loadSettings,
  loadStats,
  markTutorialSeen,
  migrateSettingsPayload,
  saveHighScore,
  saveSettings,
  saveStats,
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
const canvasStatusEl = document.getElementById('canvas-status');
const gameAnnouncerEl = document.getElementById('game-announcer');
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
  fullscreenBtn: document.getElementById('btn-fullscreen'),
};

const helpUi = {
  openBtn: document.getElementById('btn-help'),
  modal: document.getElementById('help-modal'),
  closeBtn: document.getElementById('btn-help-close'),
  replayBtn: document.getElementById('btn-help-tutorial'),
  keyMove: document.getElementById('help-key-move'),
  keyPause: document.getElementById('help-key-pause'),
  keyRestart: document.getElementById('help-key-restart'),
  keySettings: document.getElementById('help-key-settings'),
  keyHelp: document.getElementById('help-key-help'),
  keyFullscreen: document.getElementById('help-key-fullscreen'),
  touchGamepad: document.getElementById('help-touch-gamepad'),
};

const statsUi = {
  openBtn: document.getElementById('btn-stats'),
  modal: document.getElementById('stats-modal'),
  closeBtn: document.getElementById('btn-stats-close'),
  resetBtn: document.getElementById('btn-stats-reset'),
  gamesPlayed: document.getElementById('stat-games-played'),
  highScore: document.getElementById('stat-high-score'),
  bestLevel: document.getElementById('stat-best-level'),
  ghostsCaught: document.getElementById('stat-ghosts-caught'),
  pillsCollected: document.getElementById('stat-pills-collected'),
  levelsCleared: document.getElementById('stat-levels-cleared'),
  runScore: document.getElementById('stat-run-score'),
  runLevel: document.getElementById('stat-run-level'),
  runGhosts: document.getElementById('stat-run-ghosts'),
  runPills: document.getElementById('stat-run-pills'),
  runLevels: document.getElementById('stat-run-levels'),
};

const restartConfirmUi = {
  modal: document.getElementById('restart-confirm-modal'),
  confirmBtn: document.getElementById('btn-restart-confirm'),
  cancelBtn: document.getElementById('btn-restart-cancel'),
};

const tutorialUi = {
  modal: document.getElementById('tutorial-modal'),
  badge: document.getElementById('tutorial-step-badge'),
  steps: Array.from(document.querySelectorAll('[data-tutorial-step]')),
  skipBtn: document.getElementById('btn-tutorial-skip'),
  nextBtn: document.getElementById('btn-tutorial-next'),
  controlsText: document.getElementById('tutorial-controls-text'),
  settingsText: document.getElementById('tutorial-settings-text'),
};

const touchDpadEl = document.getElementById('touch-dpad');
const touchDpadButtons = Array.from(document.querySelectorAll('[data-dpad-dir]'));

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
  musicEnabled: document.getElementById('pref-music-enabled'),
  musicVolume: document.getElementById('pref-music-volume'),
  musicVolumeValue: document.getElementById('pref-music-volume-value'),
  gameplayResetBtn: document.getElementById('btn-gameplay-reset'),
  immunityPill: document.getElementById('pref-immunity-pill'),
  heroHouseImmunity: document.getElementById('pref-hero-house-immunity'),
  randomizePills: document.getElementById('pref-randomize-pills'),
  queueSlowdown: document.getElementById('pref-queue-slowdown'),
  pauseLevelStartCheckbox: document.getElementById('pref-pause-level-start'),
  confirmRestart: document.getElementById('pref-confirm-restart'),
  themeModeSelect: document.getElementById('pref-theme-mode'),
  themePresetSelect: document.getElementById('pref-theme-preset'),
  fontSelect: document.getElementById('pref-font-family'),
  colorBgInput: document.getElementById('pref-color-bg'),
  colorTextInput: document.getElementById('pref-color-text'),
  colorAccentInput: document.getElementById('pref-color-accent'),
  wallModeSelect: document.getElementById('pref-wall-mode'),
  colorWallInput: document.getElementById('pref-color-wall'),
  ghostStyleSelect: document.getElementById('pref-ghost-style'),
  accessibilityPresetSelect: document.getElementById('pref-accessibility-preset'),
  a11yPresetDesc: document.getElementById('pref-a11y-preset-desc'),
  ghostPaletteSelect: document.getElementById('pref-ghost-palette'),
  glowSelect: document.getElementById('pref-glow-intensity'),
  animationSelect: document.getElementById('pref-animation-mode'),
  uiScaleSelect: document.getElementById('pref-ui-scale'),
  screenReaderCuesToggle: document.getElementById('pref-screen-reader-cues'),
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
  unsavedBadge: document.getElementById('prefs-unsaved-badge'),
  status: document.getElementById('prefs-status'),
  resetBtn: document.getElementById('btn-prefs-reset'),
  exportBtn: document.getElementById('btn-prefs-export'),
  importBtn: document.getElementById('btn-prefs-import'),
  importInput: document.getElementById('input-prefs-import'),
  cancelBtn: document.getElementById('btn-prefs-cancel'),
  applyBtn: document.getElementById('btn-prefs-apply'),
  difficultySelect: document.getElementById('pref-difficulty'),
  ghostSpeedSelect: document.getElementById('pref-ghost-speed'),
  ghostAggressionSelect: document.getElementById('pref-ghost-aggression'),
  pillVisibilitySelect: document.getElementById('pref-pill-visibility'),
  gameSpeedSelect: document.getElementById('pref-game-speed'),
  startingLevelSelect: document.getElementById('pref-starting-level'),
  extraLivesToggle: document.getElementById('pref-extra-lives'),
  keybindButtons: Array.from(document.querySelectorAll('[data-key-action]')),
  keysResetBtn: document.getElementById('btn-keys-reset'),
  touchModeSelect: document.getElementById('pref-touch-mode'),
  dpadPositionSelect: document.getElementById('pref-dpad-position'),
  dpadSizeSelect: document.getElementById('pref-dpad-size'),
  swipeSensitivitySelect: document.getElementById('pref-swipe-sensitivity'),
  gamepadStyleSelect: document.getElementById('pref-gamepad-style'),
  gamepadVibrationToggle: document.getElementById('pref-gamepad-vibration'),
  gamepadStatus: document.getElementById('gamepad-status'),
};

const DEFAULT_PREFS = Object.freeze({
  gridSize: GRID.COLS,
  startingLives: SCORING.INITIAL_LIVES,
  soundEnabled: AUDIO.DEFAULT_ENABLED,
  soundVolume: AUDIO.DEFAULT_VOLUME,
  musicEnabled: AUDIO.DEFAULT_MUSIC_ENABLED,
  musicVolume: AUDIO.DEFAULT_MUSIC_VOLUME,
  immunityPillAffectsHouse: true,
  heroHouseImmunity: false,
  randomizePowerPills: false,
  queueSlowdownAfterOverdrive: false,
  pauseAtLevelStart: true,
  confirmRestart: false,
  fontFamily: 'google-sans',
  ghostPalette: 'classic',
  ghostStyle: 'classic',
  glowIntensity: 'medium',
  animationMode: 'system',
  uiScale: 1,
  screenReaderCues: true,
  accessibilityPreset: 'standard',
  difficulty: 'normal',
  ghostSpeed: 1,
  ghostAggression: 'normal',
  pillVisibility: 'normal',
  gameSpeed: 1,
  startingLevel: 1,
  extraLives: true,
  keybinds: Object.freeze({ ...DEFAULT_KEYBINDS }),
  touchMode: 'swipe',
  dpadPosition: 'center',
  dpadSize: 'standard',
  swipeSensitivity: 'normal',
  gamepadStyle: 'generic',
  gamepadVibration: true,
});

function clampUnit(value, fallback) {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}

function sanitizePrefs(raw) {
  const base = { ...DEFAULT_PREFS, keybinds: { ...DEFAULT_KEYBINDS } };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;

  if (Number.isInteger(raw.gridSize)) {
    base.gridSize = GRID.PRESETS.includes(raw.gridSize)
      ? raw.gridSize
      : normalizeOddSize(raw.gridSize, DEFAULT_PREFS.gridSize);
  }
  if (
    Number.isInteger(raw.startingLives) &&
    raw.startingLives >= SCORING.MIN_LIVES &&
    raw.startingLives <= SCORING.MAX_START_LIVES
  ) {
    base.startingLives = raw.startingLives;
  }
  if (typeof raw.soundEnabled === 'boolean') base.soundEnabled = raw.soundEnabled;
  base.soundVolume = clampUnit(raw.soundVolume, DEFAULT_PREFS.soundVolume);
  if (typeof raw.musicEnabled === 'boolean') base.musicEnabled = raw.musicEnabled;
  base.musicVolume = clampUnit(raw.musicVolume, DEFAULT_PREFS.musicVolume);
  if (typeof raw.immunityPillAffectsHouse === 'boolean') {
    base.immunityPillAffectsHouse = raw.immunityPillAffectsHouse;
  }
  if (typeof raw.heroHouseImmunity === 'boolean') base.heroHouseImmunity = raw.heroHouseImmunity;
  if (typeof raw.randomizePowerPills === 'boolean') base.randomizePowerPills = raw.randomizePowerPills;
  if (typeof raw.queueSlowdownAfterOverdrive === 'boolean') {
    base.queueSlowdownAfterOverdrive = raw.queueSlowdownAfterOverdrive;
  }
  if (typeof raw.pauseAtLevelStart === 'boolean') base.pauseAtLevelStart = raw.pauseAtLevelStart;
  if (typeof raw.confirmRestart === 'boolean') base.confirmRestart = raw.confirmRestart;
  if (typeof raw.screenReaderCues === 'boolean') base.screenReaderCues = raw.screenReaderCues;
  if (FONT_PRESETS[raw.fontFamily]) base.fontFamily = raw.fontFamily;
  if (GHOST_PALETTES[raw.ghostPalette]) base.ghostPalette = raw.ghostPalette;
  if (GHOST_STYLES[raw.ghostStyle]) base.ghostStyle = raw.ghostStyle;
  if (Object.hasOwn(GLOW_LEVELS, raw.glowIntensity)) base.glowIntensity = raw.glowIntensity;
  if (raw.animationMode === 'system' || raw.animationMode === 'full' || raw.animationMode === 'reduced') {
    base.animationMode = raw.animationMode;
  }
  if (UI_SCALES.includes(raw.uiScale)) base.uiScale = raw.uiScale;
  if ([0.75, 1, 1.25].includes(raw.ghostSpeed)) base.ghostSpeed = raw.ghostSpeed;
  if (['low', 'normal', 'high'].includes(raw.ghostAggression)) base.ghostAggression = raw.ghostAggression;
  if (raw.pillVisibility === 'normal' || raw.pillVisibility === 'enhanced') {
    base.pillVisibility = raw.pillVisibility;
  }
  if ([0.75, 1, 1.25].includes(raw.gameSpeed)) base.gameSpeed = raw.gameSpeed;
  if (STARTING_LEVELS.includes(raw.startingLevel)) base.startingLevel = raw.startingLevel;
  if (typeof raw.extraLives === 'boolean') base.extraLives = raw.extraLives;
  if (raw.touchMode === 'swipe' || raw.touchMode === 'dpad' || raw.touchMode === 'both') {
    base.touchMode = raw.touchMode;
  }
  if (DPAD_POSITIONS.includes(raw.dpadPosition)) base.dpadPosition = raw.dpadPosition;
  if (DPAD_SIZES.includes(raw.dpadSize)) base.dpadSize = raw.dpadSize;
  if (['low', 'normal', 'high'].includes(raw.swipeSensitivity)) {
    base.swipeSensitivity = raw.swipeSensitivity;
  }
  if (GAMEPAD_BUTTON_LABELS[raw.gamepadStyle]) base.gamepadStyle = raw.gamepadStyle;
  if (typeof raw.gamepadVibration === 'boolean') base.gamepadVibration = raw.gamepadVibration;
  if (raw.keybinds && typeof raw.keybinds === 'object') {
    for (const action of Object.keys(DEFAULT_KEYBINDS)) {
      const bound = raw.keybinds[action];
      if (typeof bound === 'string' && bound.length > 0 && bound.length <= 16) {
        base.keybinds[action] = bound;
      }
    }
  }
  base.difficulty = detectMatchingDifficulty(base);
  base.accessibilityPreset = detectMatchingAccessibilityPreset(base);
  return base;
}

const prefersReducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const savedSettings = loadSettings();
const prefs = sanitizePrefs(savedSettings?.prefs);
let lifetimeStats = loadStats();

const audio = createAudioEngine({
  enabled: prefs.soundEnabled,
  volume: prefs.soundVolume,
  musicEnabled: prefs.musicEnabled,
  musicVolume: prefs.musicVolume,
});

function setPrefsStatus(message, isError = false) {
  if (!prefsUi.status) return;
  prefsUi.status.textContent = message;
  prefsUi.status.dataset.tone = isError ? 'error' : 'ok';
}

function persistCurrentSettings() {
  const saved = saveSettings({
    version: STORAGE.SETTINGS_SCHEMA_VERSION,
    prefs: { ...prefs, keybinds: { ...prefs.keybinds } },
    theme: themeManager.getState(),
  });
  if (!saved) {
    setPrefsStatus('Could not save settings to browser storage', true);
    announceGameEvent('Warning: settings could not be saved to browser storage.');
  }
  return saved;
}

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

const initialMaze = createMaze(prefs.startingLevel, undefined, getMazeOptions());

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
  level: prefs.startingLevel,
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
  queuedSlowdownMs: 0,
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
  ghostStyle: prefs.ghostStyle,
  glowIntensity: 'medium',
  reducedMotion: false,
  pillVisibility: prefs.pillVisibility,
  runStarted: !prefs.pauseAtLevelStart,
  sessionStats: {
    ghostsCaught: 0,
    pillsCollected: 0,
    levelsCleared: 0,
  },
  theme: null,
  input: null,
};

let lastRenderedScore = 0;
let lastRenderedLives = -1;
let lastCanvasStatusText = '';
const LEVEL_ANNOUNCE_DURATION_MS = 2200;
const SVG_NS = 'http://www.w3.org/2000/svg';
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), details > summary, [tabindex]:not([tabindex="-1"])';

let wasPausedBeforeModal = false;
let lastFocusedBeforeModal = null;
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
    ghostStyle: prefsUi.ghostStyleSelect?.value || draftPrefs?.ghostStyle || prefs.ghostStyle,
    level: state.level,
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
state.theme = savedSettings?.theme
  ? themeManager.setState(savedSettings.theme)
  : themeManager.apply();

function isPrefsOpen() {
  return Boolean(prefsUi.modal && !prefsUi.modal.hidden);
}

function isHelpOpen() {
  return Boolean(helpUi.modal && !helpUi.modal.hidden);
}

function isTutorialOpen() {
  return Boolean(tutorialUi.modal && !tutorialUi.modal.hidden);
}

function isRestartConfirmOpen() {
  return Boolean(restartConfirmUi.modal && !restartConfirmUi.modal.hidden);
}

function isStatsOpen() {
  return Boolean(statsUi.modal && !statsUi.modal.hidden);
}

function isAnyModalOpen() {
  return isPrefsOpen() || isHelpOpen() || isTutorialOpen() || isRestartConfirmOpen() || isStatsOpen();
}

function getActiveModal() {
  if (isRestartConfirmOpen()) return restartConfirmUi.modal;
  if (isTutorialOpen()) return tutorialUi.modal;
  if (isHelpOpen()) return helpUi.modal;
  if (isStatsOpen()) return statsUi.modal;
  if (isPrefsOpen()) return prefsUi.modal;
  return null;
}

function syncBackgroundInert() {
  if (gameShell) {
    gameShell.inert = isAnyModalOpen();
  }
}

function getModalFocusableElements(modalEl) {
  if (!modalEl) return [];
  return Array.from(modalEl.querySelectorAll(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.closest('[hidden]')) return false;
    return el.getClientRects().length > 0;
  });
}

function prepareModalOpen(modalEl, initialFocusEl) {
  if (!modalEl) return;
  if (
    !lastFocusedBeforeModal &&
    document.activeElement instanceof window.HTMLElement &&
    !document.activeElement.closest('.modal-backdrop')
  ) {
    lastFocusedBeforeModal = document.activeElement;
  }
  modalEl.hidden = false;
  syncBackgroundInert();
  const target = initialFocusEl && !initialFocusEl.closest('[hidden]')
    ? initialFocusEl
    : getModalFocusableElements(modalEl)[0];
  target?.focus();
}

function finalizeModalClose(modalEl, { restoreFocus = true } = {}) {
  if (!modalEl) return;
  modalEl.hidden = true;
  syncBackgroundInert();
  if (restoreFocus && !isAnyModalOpen()) {
    if (lastFocusedBeforeModal && lastFocusedBeforeModal.isConnected) {
      lastFocusedBeforeModal.focus();
    }
    lastFocusedBeforeModal = null;
  }
}

let rafId = null;
let announceRafId = null;
let exportUrlTimerId = null;
let stageObserver = null;
const cleanupHandlers = [];

function addManagedListener(target, type, handler, options) {
  if (!target?.addEventListener) return;
  target.addEventListener(type, handler, options);
  cleanupHandlers.push(() => target.removeEventListener(type, handler, options));
}

const srFeedback = createScreenReaderFeedback();

function announceGameEvent(message, { isGameplayCue = false } = {}) {
  if (!gameAnnouncerEl || !message) return;
  if (!isGameplayCue) {
    srFeedback.noteEventAnnounced(performance.now());
  }
  if (announceRafId !== null) {
    window.cancelAnimationFrame(announceRafId);
    announceRafId = null;
  }
  gameAnnouncerEl.textContent = '';
  announceRafId = window.requestAnimationFrame(() => {
    announceRafId = null;
    if (gameAnnouncerEl) gameAnnouncerEl.textContent = message;
  });
}

function updateCanvasStatus() {
  if (!canvasStatusEl) return;
  const status = getGameStatusInfo();
  const next = buildCanvasStatusText({
    statusLabel: status.label,
    level: state.level,
    score: state.score,
    lives: state.lives,
    overdriveMs: state.overdriveMs,
    slowdownMs: state.slowdownMs,
    awaitingLevelStart: state.awaitingLevelStart,
    gameOver: state.gameOver,
    maze: state.maze,
    hero: state.hero,
    ghosts: state.ghosts,
  });
  if (next !== lastCanvasStatusText) {
    lastCanvasStatusText = next;
    canvasStatusEl.textContent = next;
  }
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
  canvas.style.width = '';
  canvas.style.height = '';
  const rect = (stageEl ?? canvas).getBoundingClientRect();
  if (rect.width < 32 || rect.height < 32) return;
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
    const flickerOff = !state.reducedMotion && isWarning && Math.floor(state.elapsedSec * 10) % 2 === 1;
    hud.overdriveFill.style.opacity = flickerOff ? '0.35' : '1';
  }

  if (hud.overdriveTime) {
    const active = state.overdriveMs > 0;
    hud.overdriveTime.dataset.active = active ? 'true' : 'false';
    hud.overdriveTime.textContent = active ? `${(state.overdriveMs / 1000).toFixed(1)}s` : '0.0s';
  }

  updateCanvasStatus();
}

function addScore(delta) {
  if (delta <= 0) return;
  const wasNewRecord = state.newRecordThisRun;
  state.score += delta;
  if (state.score > state.highScore) {
    state.highScore = saveHighScore(state.score);
    state.newRecordThisRun = true;
    if (!wasNewRecord) {
      announceGameEvent('New high score!');
    }
  }
}

function resetPositions() {
  state.overdriveMs = 0;
  state.slowdownMs = 0;
  state.queuedSlowdownMs = 0;
  state.ghostComboIndex = 0;
  state.heroHouseImmune = false;
  state.hero.reset(state.maze.heroSpawn);
  for (const ghost of state.ghosts) {
    ghost.respawn(state.maze.ghostHub);
  }
  srFeedback.reset(state.hero, { preserveEventGrace: true });
}

function recordRunStartIfNeeded() {
  let changed = false;
  if (!state.runStarted) {
    state.runStarted = true;
    lifetimeStats.gamesPlayed += 1;
    changed = true;
  }
  if (state.level > lifetimeStats.bestLevel) {
    lifetimeStats.bestLevel = state.level;
    changed = true;
  }
  if (changed) saveStats(lifetimeStats);
}

function syncStatsModal() {
  if (statsUi.gamesPlayed) statsUi.gamesPlayed.textContent = String(lifetimeStats.gamesPlayed);
  if (statsUi.highScore) statsUi.highScore.textContent = String(state.highScore);
  if (statsUi.bestLevel) statsUi.bestLevel.textContent = String(lifetimeStats.bestLevel);
  if (statsUi.ghostsCaught) statsUi.ghostsCaught.textContent = String(lifetimeStats.ghostsCaught);
  if (statsUi.pillsCollected) statsUi.pillsCollected.textContent = String(lifetimeStats.pillsCollected);
  if (statsUi.levelsCleared) statsUi.levelsCleared.textContent = String(lifetimeStats.levelsCleared);
  if (statsUi.runScore) statsUi.runScore.textContent = String(state.score);
  if (statsUi.runLevel) statsUi.runLevel.textContent = String(state.level);
  if (statsUi.runGhosts) statsUi.runGhosts.textContent = String(state.sessionStats.ghostsCaught);
  if (statsUi.runPills) statsUi.runPills.textContent = String(state.sessionStats.pillsCollected);
  if (statsUi.runLevels) statsUi.runLevels.textContent = String(state.sessionStats.levelsCleared);
}

function openStatsModal() {
  if (!statsUi.modal || isStatsOpen()) return;
  if (!isAnyModalOpen()) {
    wasPausedBeforeModal = state.paused;
    state.paused = true;
  }
  syncStatsModal();
  prepareModalOpen(statsUi.modal, statsUi.closeBtn);
}

function closeStatsModal() {
  if (!statsUi.modal || !isStatsOpen()) return;
  finalizeModalClose(statsUi.modal);
  if (!state.gameOver && !isAnyModalOpen()) {
    state.paused = wasPausedBeforeModal;
  }
}

function onResetStats() {
  lifetimeStats = clearStats();
  state.sessionStats = { ghostsCaught: 0, pillsCollected: 0, levelsCleared: 0 };
  syncStatsModal();
  announceGameEvent('Statistics reset.');
}

function resumeFromPause() {
  const wasAwaiting = state.awaitingLevelStart;
  state.paused = false;
  state.awaitingLevelStart = false;
  state.heroResumeAnimMs = TIMINGS.HERO_RESUME_ANIM_MS;
  recordRunStartIfNeeded();
  const exits = formatDirectionsList(
    state.maze.getValidDirections(Math.round(state.hero.x), Math.round(state.hero.y))
  );
  announceGameEvent(
    wasAwaiting
      ? `Level ${state.level} started. Open: ${exits}.`
      : `Game resumed. Open: ${exits}.`
  );
}

function pauseGame() {
  if (state.paused) return;
  state.paused = true;
  announceGameEvent('Game paused.');
}

function advanceLevel() {
  state.level += 1;
  if (state.level > lifetimeStats.bestLevel) {
    lifetimeStats.bestLevel = state.level;
    saveStats(lifetimeStats);
  }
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
  announceGameEvent(
    `Game restarted. Level ${state.level}. ${state.paused ? 'Ready. Press a direction key or Enter to start.' : 'Started.'}`
  );
}

function restartGame() {
  state.score = 0;
  lastRenderedScore = 0;
  state.newRecordThisRun = false;
  state.levelAnnounceMs = 0;
  state.level = prefs.startingLevel;
  state.lives = prefs.startingLives;
  state.paused = prefs.pauseAtLevelStart;
  state.awaitingLevelStart = prefs.pauseAtLevelStart;
  state.heroResumeAnimMs = 0;
  state.gameOver = false;
  state.levelClearMs = 0;
  state.levelClearBonusLife = false;
  state.overdriveMaxMs = getOverdriveDurationMs(state.level);
  state.slowdownMs = 0;
  state.queuedSlowdownMs = 0;
  state.runStarted = !prefs.pauseAtLevelStart;
  state.sessionStats = { ghostsCaught: 0, pillsCollected: 0, levelsCleared: 0 };
  if (state.runStarted) recordRunStartIfNeeded();
  state.maze = createMaze(state.level, undefined, getMazeOptions());
  syncCanvasSize();
  state.input?.clearBuffer();
  resetSpecialPillsForLevel();
  resetPositions();
  announceGameEvent(
    `Game restarted. Level ${state.level}. ${state.paused ? 'Ready. Press a direction key or Enter to start.' : 'Started.'}`
  );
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
      const pts = SCORING.GHOST_COMBO[idx];
      addScore(pts);
      state.ghostComboIndex += 1;
      state.sessionStats.ghostsCaught += 1;
      lifetimeStats.ghostsCaught += 1;
      saveStats(lifetimeStats);
      announceGameEvent(`Ghost eaten. Plus ${pts} points.`);
      state.input?.rumble(100, 0.35, 0.2);
      if (ghost.mode === 'active') {
        ghost.sendHome();
      } else {
        ghost.resetHouseCooldown();
      }
    } else if (prefs.heroHouseImmunity && heroInHouse) {
      continue;
    } else {
      state.lives = Math.max(0, state.lives - 1);
      state.input?.rumble(240, 0.7, 0.65);
      if (state.lives === 0) {
        state.gameOver = true;
        announceGameEvent(
          `Game over. Final score ${state.score}. Press Enter or Restart to play again.`
        );
      } else {
        announceGameEvent(`Life lost. ${state.lives} ${state.lives === 1 ? 'life' : 'lives'} remaining.`);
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

  if (!prefs.extraLives) {
    if (lifePill.active) {
      state.maze.clearPillAt(lifePill.x, lifePill.y, PILL.LIFE);
      lifePill.active = false;
      lifePill.remainingMs = 0;
    }
  } else if (lifePill.active) {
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

  const simDt = dt * prefs.gameSpeed;
  const dtMs = simDt * 1000;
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
      if (state.queuedSlowdownMs > 0) {
        state.slowdownMs += state.queuedSlowdownMs;
        state.queuedSlowdownMs = 0;
        announceGameEvent('Overdrive ended. Ghosts slowed down.');
      } else {
        announceGameEvent('Overdrive ended.');
      }
    }
  }
  if (state.slowdownMs > 0) {
    state.slowdownMs = Math.max(0, state.slowdownMs - dtMs);
  }

  updateSpecialPills(dtMs);

  const bufferedDir = state.input?.getBufferedDirection() ?? null;
  const result = state.hero.update(simDt, state.maze, bufferedDir);

  if (result.consumedBuffer) {
    state.input?.clearBuffer();
  }
  if (result.scoreDelta > 0) {
    addScore(result.scoreDelta);
  }
  if (result.consumedPill !== PILL.NONE) {
    state.sessionStats.pillsCollected += 1;
    lifetimeStats.pillsCollected += 1;
    saveStats(lifetimeStats);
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
    announceGameEvent(`Extra life! ${state.lives} lives.`);
  }
  if (result.activatedSlowdown) {
    if (prefs.queueSlowdownAfterOverdrive && state.overdriveMs > 0) {
      state.queuedSlowdownMs += TIMINGS.SLOWDOWN_DURATION_MS;
      announceGameEvent('Slowdown queued for after Overdrive.');
    } else {
      state.slowdownMs = TIMINGS.SLOWDOWN_DURATION_MS;
      announceGameEvent('Ghosts slowed down.');
    }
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
    state.input?.rumble(140, 0.45, 0.3);
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(true, { includeHouse: prefs.immunityPillAffectsHouse });
    }
    announceGameEvent('Overdrive active. Ghosts are vulnerable.');
  }

  if (state.maze.getRemainingStandardPills() === 0) {
    state.sessionStats.levelsCleared += 1;
    lifetimeStats.levelsCleared += 1;
    saveStats(lifetimeStats);
    state.levelClearMs = LEVEL_CLEAR_DURATION_MS;
    state.levelClearBonusLife = false;
    if (prefs.extraLives && state.level >= 2 && state.level % 2 === 0 && state.lives < SCORING.MAX_LIVES) {
      state.lives += 1;
      state.levelClearBonusLife = true;
    }
    state.overdriveMs = 0;
    state.slowdownMs = 0;
    state.queuedSlowdownMs = 0;
    state.ghostComboIndex = 0;
    for (const ghost of state.ghosts) {
      ghost.setVulnerable(false);
    }
    announceGameEvent(
      state.levelClearBonusLife
        ? `Level ${state.level} cleared. Bonus life awarded.`
        : `Level ${state.level} cleared.`
    );
    return;
  }

  const cipher = state.ghosts[0];
  const slowdownActive = state.slowdownMs > 0;
  for (const ghost of state.ghosts) {
    ghost.update(simDt, state.maze, state.hero, cipher, state.level, {
      slowdownActive,
      ghostSpeedMultiplier: prefs.ghostSpeed,
      aggression: prefs.ghostAggression,
    });
  }

  state.heroHouseImmune = prefs.heroHouseImmunity && isHeroInHouse();
  handleGhostCollisions();
  if (!state.paused && !state.gameOver && state.levelClearMs === 0 && !isAnyModalOpen()) {
    const cue = srFeedback.evaluateGameplayCue({
      nowMs: performance.now(),
      enabled: prefs.screenReaderCues,
      maze: state.maze,
      hero: state.hero,
      ghosts: state.ghosts,
      overdriveMs: state.overdriveMs,
    });
    if (cue) announceGameEvent(cue, { isGameplayCue: true });
  }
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

  state.input?.pollGamepad();
  if (isPrefsOpen()) updateGamepadStatus();
  audio.setMusicPlaying(!state.paused && !state.gameOver && !isAnyModalOpen());
  update(dt);
  updateHud();
  renderer.render(state);
  rafId = window.requestAnimationFrame(tick);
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
  updateUnsavedIndicator();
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
  const musicPct = Math.round(prefs.musicVolume * 100);
  setToggleState(prefsUi.musicEnabled, prefs.musicEnabled);
  if (prefsUi.musicVolume) {
    prefsUi.musicVolume.value = String(musicPct);
  }
  if (prefsUi.musicVolumeValue) {
    prefsUi.musicVolumeValue.textContent = `${musicPct}%`;
  }
}

function onHudSoundToggle() {
  audio.unlock();
  prefs.soundEnabled = !prefs.soundEnabled;
  audio.setEnabled(prefs.soundEnabled);
  syncAudioUi();
  persistCurrentSettings();
}

function onHudVolumeInput() {
  if (!hud.volumeSlider) return;
  audio.unlock();
  prefs.soundVolume = Number(hud.volumeSlider.value) / 100;
  audio.setVolume(prefs.soundVolume);
  syncAudioUi();
  persistCurrentSettings();
}

function onModalVolumeInput() {
  if (prefsUi.soundVolume && prefsUi.soundVolumeValue) {
    prefsUi.soundVolumeValue.textContent = `${prefsUi.soundVolume.value}%`;
  }
  updateUnsavedIndicator();
}

function onModalMusicVolumeInput() {
  if (prefsUi.musicVolume && prefsUi.musicVolumeValue) {
    prefsUi.musicVolumeValue.textContent = `${prefsUi.musicVolume.value}%`;
  }
  updateUnsavedIndicator();
}

function syncFullscreenUi() {
  if (!hud.fullscreenBtn) return;
  const supported = Boolean(document.fullscreenEnabled);
  hud.fullscreenBtn.hidden = !supported;
  if (!supported) return;
  const active = Boolean(document.fullscreenElement);
  hud.fullscreenBtn.setAttribute('aria-pressed', String(active));
  hud.fullscreenBtn.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
  hud.fullscreenBtn.dataset.fullscreen = String(active);
}

function toggleFullscreen() {
  if (!document.fullscreenEnabled) return;
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {});
  } else {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

function syncCustomGridVisibility(isCustom) {
  if (prefsUi.gridCustomRow) {
    prefsUi.gridCustomRow.hidden = !isCustom;
  }
}

let capturingAction = null;

function formatKeyLabel(key) {
  if (!key) return '?';
  if (key === ' ') return 'Space';
  if (key === 'ArrowUp') return '↑';
  if (key === 'ArrowDown') return '↓';
  if (key === 'ArrowLeft') return '←';
  if (key === 'ArrowRight') return '→';
  return key.length === 1 ? key.toUpperCase() : key;
}

function setKeyElements(container, keys) {
  if (!container) return;
  const nodes = [];
  keys.forEach((keyText, index) => {
    if (index > 0) nodes.push(document.createTextNode(' / '));
    const kbd = document.createElement('kbd');
    kbd.className = 'help-key';
    kbd.textContent = keyText;
    nodes.push(kbd);
  });
  container.replaceChildren(...nodes);
}

function syncControlHints() {
  const kb = prefs.keybinds;
  const moveText = [
    formatKeyLabel(kb.up),
    formatKeyLabel(kb.down),
    formatKeyLabel(kb.left),
    formatKeyLabel(kb.right),
  ].join(' ');
  setKeyElements(helpUi.keyMove, [moveText, 'W A S D']);
  setKeyElements(helpUi.keyPause, [formatKeyLabel(kb.pause), 'Esc', 'Enter']);
  setKeyElements(helpUi.keyRestart, [formatKeyLabel(kb.restart)]);
  setKeyElements(helpUi.keySettings, [formatKeyLabel(kb.settings)]);
  setKeyElements(helpUi.keyHelp, [formatKeyLabel(kb.help)]);
  setKeyElements(helpUi.keyFullscreen, [formatKeyLabel(kb.fullscreen)]);

  const touchLabel =
    prefs.touchMode === 'dpad'
      ? 'On-Screen D-Pad'
      : prefs.touchMode === 'both'
        ? 'Swipe + D-Pad'
        : 'Swipe';
  const padLabels = GAMEPAD_BUTTON_LABELS[prefs.gamepadStyle] ?? GAMEPAD_BUTTON_LABELS.generic;
  if (helpUi.touchGamepad) {
    helpUi.touchGamepad.textContent =
      `${touchLabel} · ${padLabels.label} (${padLabels.confirm} Resume, ${padLabels.pause} Pause, ${padLabels.restart} Restart)`;
  }
  if (tutorialUi.controlsText) {
    tutorialUi.controlsText.textContent =
      `Move with ${moveText} (or W A S D), ${touchLabel}, or Gamepad. Collect all standard pills to clear the level.`;
  }
  if (tutorialUi.settingsText) {
    tutorialUi.settingsText.textContent =
      `Press ${formatKeyLabel(kb.pause)} or Esc to pause/resume, ${formatKeyLabel(kb.restart)} to restart, ${formatKeyLabel(kb.fullscreen)} for fullscreen, ${formatKeyLabel(kb.help)} for How to Play, and ${formatKeyLabel(kb.settings)} for Settings (saved across visits, with Export/Import).`;
  }
}

function syncTouchDpadVisibility() {
  if (!touchDpadEl) return;
  touchDpadEl.hidden = prefs.touchMode === 'swipe';
  touchDpadEl.dataset.dpadPos = prefs.dpadPosition;
  touchDpadEl.dataset.dpadSize = prefs.dpadSize;
}

function updateGamepadStatus() {
  if (!prefsUi.gamepadStatus) return;
  const padName = state.input?.getConnectedGamepadName?.() ?? null;
  prefsUi.gamepadStatus.dataset.connected = padName ? 'true' : 'false';
  prefsUi.gamepadStatus.textContent = padName
    ? `Connected: ${padName}`
    : 'No gamepad detected — press any controller button to connect.';
}

function stopKeyCapture() {
  capturingAction = null;
  for (const btn of prefsUi.keybindButtons) {
    btn.dataset.capturing = 'false';
  }
}

function syncKeybindButtons() {
  const sourceKeys = draftPrefs?.keybinds ?? prefs.keybinds;
  for (const btn of prefsUi.keybindButtons) {
    const action = btn.dataset.keyAction;
    if (!action) continue;
    btn.textContent =
      capturingAction === action ? 'Press a key...' : formatKeyLabel(sourceKeys[action]);
    btn.dataset.capturing = capturingAction === action ? 'true' : 'false';
  }
}

function detectMatchingAccessibilityPreset(p) {
  for (const [key, preset] of Object.entries(ACCESSIBILITY_PRESETS)) {
    if (
      p.ghostPalette === preset.ghostPalette &&
      p.glowIntensity === preset.glowIntensity &&
      p.animationMode === preset.animationMode &&
      p.uiScale === preset.uiScale &&
      p.pillVisibility === preset.pillVisibility
    ) {
      return key;
    }
  }
  return 'custom';
}

function syncAccessibilityPresetDesc(presetKey) {
  if (!prefsUi.a11yPresetDesc) return;
  const preset = ACCESSIBILITY_PRESETS[presetKey];
  prefsUi.a11yPresetDesc.textContent = preset
    ? preset.description
    : 'Custom combination of palette, glow, motion, UI scale, and pill visibility.';
}

function applyAccessibilityPresetToDraft(presetKey) {
  if (!draftPrefs) return;
  const preset = ACCESSIBILITY_PRESETS[presetKey];
  if (!preset) {
    draftPrefs.accessibilityPreset = 'custom';
    syncAccessibilityPresetDesc('custom');
    updateUnsavedIndicator();
    return;
  }
  draftPrefs.accessibilityPreset = presetKey;
  draftPrefs.ghostPalette = preset.ghostPalette;
  draftPrefs.glowIntensity = preset.glowIntensity;
  draftPrefs.animationMode = preset.animationMode;
  draftPrefs.uiScale = preset.uiScale;
  draftPrefs.pillVisibility = preset.pillVisibility;
  draftPrefs.difficulty = detectMatchingDifficulty(draftPrefs);
  syncPrefsModalInputs();
  updateThemePreview();
}

function detectMatchingDifficulty(p) {
  for (const [key, preset] of Object.entries(DIFFICULTY_PRESETS)) {
    if (
      p.ghostSpeed === preset.ghostSpeed &&
      p.ghostAggression === preset.ghostAggression &&
      p.pillVisibility === preset.pillVisibility &&
      p.gameSpeed === preset.gameSpeed &&
      p.startingLevel === preset.startingLevel &&
      p.startingLives === preset.startingLives &&
      p.extraLives === preset.extraLives &&
      p.queueSlowdownAfterOverdrive === preset.queueSlowdownAfterOverdrive
    ) {
      return key;
    }
  }
  return 'custom';
}

function applyDifficultyPresetToDraft(presetKey) {
  if (!draftPrefs) return;
  const preset = DIFFICULTY_PRESETS[presetKey];
  if (!preset) {
    draftPrefs.difficulty = 'custom';
    return;
  }
  draftPrefs.difficulty = presetKey;
  draftPrefs.ghostSpeed = preset.ghostSpeed;
  draftPrefs.ghostAggression = preset.ghostAggression;
  draftPrefs.pillVisibility = preset.pillVisibility;
  draftPrefs.gameSpeed = preset.gameSpeed;
  draftPrefs.startingLevel = preset.startingLevel;
  draftPrefs.startingLives = preset.startingLives;
  draftPrefs.extraLives = preset.extraLives;
  draftPrefs.queueSlowdownAfterOverdrive = preset.queueSlowdownAfterOverdrive;
  syncPrefsModalInputs();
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
  if (prefsUi.difficultySelect) prefsUi.difficultySelect.value = sourcePrefs.difficulty;
  if (prefsUi.ghostSpeedSelect) prefsUi.ghostSpeedSelect.value = String(sourcePrefs.ghostSpeed);
  if (prefsUi.ghostAggressionSelect) prefsUi.ghostAggressionSelect.value = sourcePrefs.ghostAggression;
  if (prefsUi.pillVisibilitySelect) prefsUi.pillVisibilitySelect.value = sourcePrefs.pillVisibility;
  if (prefsUi.gameSpeedSelect) prefsUi.gameSpeedSelect.value = String(sourcePrefs.gameSpeed);
  if (prefsUi.startingLevelSelect) prefsUi.startingLevelSelect.value = String(sourcePrefs.startingLevel);
  setToggleState(prefsUi.extraLivesToggle, sourcePrefs.extraLives);
  setToggleState(prefsUi.soundEnabled, sourcePrefs.soundEnabled);
  const volumePct = Math.round(sourcePrefs.soundVolume * 100);
  if (prefsUi.soundVolume) prefsUi.soundVolume.value = String(volumePct);
  if (prefsUi.soundVolumeValue) prefsUi.soundVolumeValue.textContent = `${volumePct}%`;
  setToggleState(prefsUi.musicEnabled, sourcePrefs.musicEnabled);
  const musicPct = Math.round(sourcePrefs.musicVolume * 100);
  if (prefsUi.musicVolume) prefsUi.musicVolume.value = String(musicPct);
  if (prefsUi.musicVolumeValue) prefsUi.musicVolumeValue.textContent = `${musicPct}%`;
  setToggleState(prefsUi.immunityPill, sourcePrefs.immunityPillAffectsHouse);
  setToggleState(prefsUi.heroHouseImmunity, sourcePrefs.heroHouseImmunity);
  setToggleState(prefsUi.randomizePills, sourcePrefs.randomizePowerPills);
  setToggleState(prefsUi.queueSlowdown, sourcePrefs.queueSlowdownAfterOverdrive);
  setToggleState(prefsUi.pauseLevelStartCheckbox, sourcePrefs.pauseAtLevelStart);
  setToggleState(prefsUi.confirmRestart, sourcePrefs.confirmRestart);
  if (prefsUi.fontSelect) prefsUi.fontSelect.value = sourcePrefs.fontFamily;
  if (prefsUi.ghostStyleSelect) prefsUi.ghostStyleSelect.value = sourcePrefs.ghostStyle;
  if (prefsUi.accessibilityPresetSelect) {
    const matchedA11y = detectMatchingAccessibilityPreset(sourcePrefs);
    sourcePrefs.accessibilityPreset = matchedA11y;
    prefsUi.accessibilityPresetSelect.value = matchedA11y;
    syncAccessibilityPresetDesc(matchedA11y);
  }
  if (prefsUi.ghostPaletteSelect) prefsUi.ghostPaletteSelect.value = sourcePrefs.ghostPalette;
  if (prefsUi.glowSelect) prefsUi.glowSelect.value = sourcePrefs.glowIntensity;
  if (prefsUi.animationSelect) prefsUi.animationSelect.value = sourcePrefs.animationMode;
  if (prefsUi.uiScaleSelect) prefsUi.uiScaleSelect.value = String(sourcePrefs.uiScale);
  setToggleState(prefsUi.screenReaderCuesToggle, sourcePrefs.screenReaderCues);
  if (prefsUi.touchModeSelect) prefsUi.touchModeSelect.value = sourcePrefs.touchMode;
  if (prefsUi.dpadPositionSelect) prefsUi.dpadPositionSelect.value = sourcePrefs.dpadPosition;
  if (prefsUi.dpadSizeSelect) prefsUi.dpadSizeSelect.value = sourcePrefs.dpadSize;
  if (prefsUi.swipeSensitivitySelect) prefsUi.swipeSensitivitySelect.value = sourcePrefs.swipeSensitivity;
  if (prefsUi.gamepadStyleSelect) prefsUi.gamepadStyleSelect.value = sourcePrefs.gamepadStyle;
  setToggleState(prefsUi.gamepadVibrationToggle, sourcePrefs.gamepadVibration);
  syncKeybindButtons();
  updateGamepadStatus();
  syncThemeInputs();
  syncApplyButtonLabel();
  updateUnsavedIndicator();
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

function readDraftStartingLevel() {
  const chosen = Number(prefsUi.startingLevelSelect?.value);
  return STARTING_LEVELS.includes(chosen) ? chosen : prefs.startingLevel;
}

function doesDraftRequireRestart() {
  if (!isPrefsOpen()) return false;
  const nextGridSize = readDraftGridSize();
  const nextLives = readDraftStartingLives();
  const nextLevel = readDraftStartingLevel();
  const nextRandomize = prefsUi.randomizePills
    ? getToggleState(prefsUi.randomizePills)
    : prefs.randomizePowerPills;
  return (
    nextGridSize !== prefs.gridSize ||
    nextLives !== prefs.startingLives ||
    nextLevel !== prefs.startingLevel ||
    nextRandomize !== prefs.randomizePowerPills
  );
}

function syncApplyButtonLabel() {
  if (!prefsUi.applyBtn) return;
  prefsUi.applyBtn.textContent = doesDraftRequireRestart() ? 'APPLY & RESTART' : 'APPLY SETTINGS';
}

function readDraftSnapshot() {
  const base = draftPrefs ? { ...draftPrefs, keybinds: { ...draftPrefs.keybinds } } : { ...prefs, keybinds: { ...prefs.keybinds } };
  base.gridSize = readDraftGridSize();
  base.startingLives = readDraftStartingLives();
  base.startingLevel = readDraftStartingLevel();
  if (prefsUi.ghostSpeedSelect) base.ghostSpeed = Number(prefsUi.ghostSpeedSelect.value) || 1;
  if (prefsUi.ghostAggressionSelect) base.ghostAggression = prefsUi.ghostAggressionSelect.value;
  if (prefsUi.pillVisibilitySelect) base.pillVisibility = prefsUi.pillVisibilitySelect.value;
  if (prefsUi.gameSpeedSelect) base.gameSpeed = Number(prefsUi.gameSpeedSelect.value) || 1;
  if (prefsUi.extraLivesToggle) base.extraLives = getToggleState(prefsUi.extraLivesToggle);
  if (prefsUi.touchModeSelect) base.touchMode = prefsUi.touchModeSelect.value;
  if (prefsUi.dpadPositionSelect) base.dpadPosition = prefsUi.dpadPositionSelect.value;
  if (prefsUi.dpadSizeSelect) base.dpadSize = prefsUi.dpadSizeSelect.value;
  if (prefsUi.swipeSensitivitySelect) base.swipeSensitivity = prefsUi.swipeSensitivitySelect.value;
  if (prefsUi.gamepadStyleSelect) base.gamepadStyle = prefsUi.gamepadStyleSelect.value;
  if (prefsUi.gamepadVibrationToggle) base.gamepadVibration = getToggleState(prefsUi.gamepadVibrationToggle);
  if (prefsUi.screenReaderCuesToggle) {
    base.screenReaderCues = getToggleState(prefsUi.screenReaderCuesToggle);
  }
  if (prefsUi.soundEnabled) base.soundEnabled = getToggleState(prefsUi.soundEnabled);
  if (prefsUi.soundVolume) base.soundVolume = Number(prefsUi.soundVolume.value) / 100;
  if (prefsUi.musicEnabled) base.musicEnabled = getToggleState(prefsUi.musicEnabled);
  if (prefsUi.musicVolume) base.musicVolume = Number(prefsUi.musicVolume.value) / 100;
  if (prefsUi.immunityPill) base.immunityPillAffectsHouse = getToggleState(prefsUi.immunityPill);
  if (prefsUi.heroHouseImmunity) base.heroHouseImmunity = getToggleState(prefsUi.heroHouseImmunity);
  if (prefsUi.randomizePills) base.randomizePowerPills = getToggleState(prefsUi.randomizePills);
  if (prefsUi.queueSlowdown) base.queueSlowdownAfterOverdrive = getToggleState(prefsUi.queueSlowdown);
  if (prefsUi.pauseLevelStartCheckbox) base.pauseAtLevelStart = getToggleState(prefsUi.pauseLevelStartCheckbox);
  if (prefsUi.confirmRestart) base.confirmRestart = getToggleState(prefsUi.confirmRestart);
  if (prefsUi.fontSelect) base.fontFamily = prefsUi.fontSelect.value;
  if (prefsUi.ghostStyleSelect) base.ghostStyle = prefsUi.ghostStyleSelect.value;
  if (prefsUi.ghostPaletteSelect) base.ghostPalette = prefsUi.ghostPaletteSelect.value;
  if (prefsUi.glowSelect) base.glowIntensity = prefsUi.glowSelect.value;
  if (prefsUi.animationSelect) base.animationMode = prefsUi.animationSelect.value;
  if (prefsUi.uiScaleSelect) base.uiScale = Number(prefsUi.uiScaleSelect.value) || 1;
  base.difficulty = detectMatchingDifficulty(base);
  base.accessibilityPreset = detectMatchingAccessibilityPreset(base);
  return base;
}

function isPrefsDraftDirty() {
  if (!isPrefsOpen() || !draftPrefs) return false;
  const candidate = readDraftSnapshot();
  for (const key of Object.keys(DEFAULT_PREFS)) {
    if (key === 'keybinds') continue;
    if (candidate[key] !== prefs[key]) return true;
  }
  for (const action of Object.keys(DEFAULT_KEYBINDS)) {
    if (candidate.keybinds[action] !== prefs.keybinds[action]) return true;
  }
  if (!draftThemeState) return false;
  const activeTheme = themeManager.getState();
  if (
    draftThemeState.mode !== activeTheme.mode ||
    draftThemeState.preset !== activeTheme.preset ||
    draftThemeState.wallColorMode !== activeTheme.wallColorMode ||
    draftThemeState.wallCustomColor.dark !== activeTheme.wallCustomColor.dark ||
    draftThemeState.wallCustomColor.light !== activeTheme.wallCustomColor.light
  ) {
    return true;
  }
  for (const scheme of ['dark', 'light']) {
    for (const field of ['bg', 'text', 'accent']) {
      if (draftThemeState.customColors[scheme][field] !== activeTheme.customColors[scheme][field]) {
        return true;
      }
    }
  }
  return false;
}

function updateUnsavedIndicator() {
  const dirty = isPrefsDraftDirty();
  if (prefsUi.unsavedBadge) prefsUi.unsavedBadge.hidden = !dirty;
  if (prefsUi.applyBtn) prefsUi.applyBtn.dataset.dirty = dirty ? 'true' : 'false';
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
  draftPrefs = { ...prefs, keybinds: { ...prefs.keybinds } };
  stopKeyCapture();
  setPrefsStatus('');
  activatePrefsTab('tab-appearance');
  syncPrefsModalInputs();
  prepareModalOpen(prefsUi.modal, prefsUi.tabs[0]);
  updateThemePreview();
  updateUnsavedIndicator();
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
  updateUnsavedIndicator();
}

function closePrefsModal() {
  if (!prefsUi.modal || prefsUi.modal.hidden) return;
  stopKeyCapture();
  draftThemeState = null;
  draftPrefs = null;
  updateUnsavedIndicator();
  finalizeModalClose(prefsUi.modal);
  if (!state.gameOver) state.paused = wasPausedBeforeModal;
}

function openHelpModal() {
  if (!helpUi.modal) return;
  wasPausedBeforeModal = state.paused;
  if (!state.gameOver) state.paused = true;
  prepareModalOpen(helpUi.modal, helpUi.closeBtn);
}

function closeHelpModal() {
  if (!helpUi.modal || helpUi.modal.hidden) return;
  finalizeModalClose(helpUi.modal);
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
  prepareModalOpen(tutorialUi.modal, tutorialUi.nextBtn);
}

function closeTutorialModal({ markSeen = true } = {}) {
  if (!tutorialUi.modal || tutorialUi.modal.hidden) return;
  finalizeModalClose(tutorialUi.modal);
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
  stopKeyCapture();
  prefs.gridSize = readDraftGridSize();
  prefs.startingLives = readDraftStartingLives();
  prefs.startingLevel = readDraftStartingLevel();
  if (prefsUi.ghostSpeedSelect) prefs.ghostSpeed = Number(prefsUi.ghostSpeedSelect.value) || 1;
  if (prefsUi.ghostAggressionSelect) prefs.ghostAggression = prefsUi.ghostAggressionSelect.value;
  if (prefsUi.pillVisibilitySelect) {
    prefs.pillVisibility = prefsUi.pillVisibilitySelect.value;
    state.pillVisibility = prefs.pillVisibility;
  }
  if (prefsUi.gameSpeedSelect) prefs.gameSpeed = Number(prefsUi.gameSpeedSelect.value) || 1;
  if (prefsUi.extraLivesToggle) prefs.extraLives = getToggleState(prefsUi.extraLivesToggle);
  prefs.difficulty = detectMatchingDifficulty(prefs);
  if (draftPrefs?.keybinds) {
    prefs.keybinds = { ...draftPrefs.keybinds };
    state.input?.setKeybinds(prefs.keybinds);
  }
  if (prefsUi.touchModeSelect) {
    prefs.touchMode = prefsUi.touchModeSelect.value;
    state.input?.setTouchMode(prefs.touchMode);
  }
  if (prefsUi.dpadPositionSelect && DPAD_POSITIONS.includes(prefsUi.dpadPositionSelect.value)) {
    prefs.dpadPosition = prefsUi.dpadPositionSelect.value;
  }
  if (prefsUi.dpadSizeSelect && DPAD_SIZES.includes(prefsUi.dpadSizeSelect.value)) {
    prefs.dpadSize = prefsUi.dpadSizeSelect.value;
  }
  syncTouchDpadVisibility();
  if (prefsUi.swipeSensitivitySelect) {
    prefs.swipeSensitivity = prefsUi.swipeSensitivitySelect.value;
    state.input?.setSwipeSensitivity(prefs.swipeSensitivity);
  }
  if (prefsUi.gamepadStyleSelect) prefs.gamepadStyle = prefsUi.gamepadStyleSelect.value;
  if (prefsUi.gamepadVibrationToggle) {
    prefs.gamepadVibration = getToggleState(prefsUi.gamepadVibrationToggle);
    state.input?.setGamepadVibration(prefs.gamepadVibration);
  }
  if (prefsUi.screenReaderCuesToggle) {
    prefs.screenReaderCues = getToggleState(prefsUi.screenReaderCuesToggle);
  }
  if (prefsUi.soundEnabled) {
    prefs.soundEnabled = getToggleState(prefsUi.soundEnabled);
    audio.setEnabled(prefs.soundEnabled);
  }
  if (prefsUi.soundVolume) {
    prefs.soundVolume = Number(prefsUi.soundVolume.value) / 100;
    audio.setVolume(prefs.soundVolume);
  }
  if (prefsUi.musicEnabled) {
    prefs.musicEnabled = getToggleState(prefsUi.musicEnabled);
    audio.setMusicEnabled(prefs.musicEnabled);
  }
  if (prefsUi.musicVolume) {
    prefs.musicVolume = Number(prefsUi.musicVolume.value) / 100;
    audio.setMusicVolume(prefs.musicVolume);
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
  if (prefsUi.queueSlowdown) {
    prefs.queueSlowdownAfterOverdrive = getToggleState(prefsUi.queueSlowdown);
  }
  if (prefsUi.pauseLevelStartCheckbox) {
    prefs.pauseAtLevelStart = getToggleState(prefsUi.pauseLevelStartCheckbox);
  }
  if (prefsUi.confirmRestart) {
    prefs.confirmRestart = getToggleState(prefsUi.confirmRestart);
  }
  if (draftThemeState) {
    themeManager.setState(draftThemeState);
  }
  if (prefsUi.fontSelect) {
    applyFontFamily(prefsUi.fontSelect.value);
  }
  if (prefsUi.ghostStyleSelect) applyGhostStyle(prefsUi.ghostStyleSelect.value);
  if (prefsUi.ghostPaletteSelect) applyGhostPalette(prefsUi.ghostPaletteSelect.value);
  if (prefsUi.glowSelect) applyGlowIntensity(prefsUi.glowSelect.value);
  if (prefsUi.animationSelect) applyAnimationMode(prefsUi.animationSelect.value);
  if (prefsUi.uiScaleSelect) applyUiScale(prefsUi.uiScaleSelect.value);
  prefs.accessibilityPreset = detectMatchingAccessibilityPreset(prefs);
  syncAudioUi();
  syncControlHints();
  persistCurrentSettings();
  draftThemeState = null;
  draftPrefs = null;
  updateUnsavedIndicator();
  if (prefsUi.modal) finalizeModalClose(prefsUi.modal);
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

function applyGhostStyle(styleKey) {
  const valid = GHOST_STYLES[styleKey] ? styleKey : 'classic';
  prefs.ghostStyle = valid;
  state.ghostStyle = valid;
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
    draftPrefs.ghostStyle = DEFAULT_PREFS.ghostStyle;
    draftPrefs.ghostPalette = DEFAULT_PREFS.ghostPalette;
    draftPrefs.glowIntensity = DEFAULT_PREFS.glowIntensity;
    draftPrefs.animationMode = DEFAULT_PREFS.animationMode;
    draftPrefs.uiScale = DEFAULT_PREFS.uiScale;
    draftPrefs.accessibilityPreset = detectMatchingAccessibilityPreset(draftPrefs);
  }
  if (prefsUi.fontSelect) prefsUi.fontSelect.value = DEFAULT_PREFS.fontFamily;
  if (prefsUi.ghostStyleSelect) prefsUi.ghostStyleSelect.value = DEFAULT_PREFS.ghostStyle;
  if (prefsUi.ghostPaletteSelect) prefsUi.ghostPaletteSelect.value = DEFAULT_PREFS.ghostPalette;
  if (prefsUi.glowSelect) prefsUi.glowSelect.value = DEFAULT_PREFS.glowIntensity;
  if (prefsUi.animationSelect) prefsUi.animationSelect.value = DEFAULT_PREFS.animationMode;
  if (prefsUi.uiScaleSelect) prefsUi.uiScaleSelect.value = String(DEFAULT_PREFS.uiScale);
  if (prefsUi.accessibilityPresetSelect) {
    const matched = draftPrefs?.accessibilityPreset ?? DEFAULT_PREFS.accessibilityPreset;
    prefsUi.accessibilityPresetSelect.value = matched;
    syncAccessibilityPresetDesc(matched);
  }
  syncThemeInputs();
  updateThemePreview();
  updateUnsavedIndicator();
  if (!silent) {
    setPrefsStatus('Theme reset in preview (click Apply to save)');
  }
}

function resetGameplayToDefault() {
  if (!draftPrefs) return;
  const gameplayKeys = [
    'gridSize',
    'startingLives',
    'soundEnabled',
    'soundVolume',
    'musicEnabled',
    'musicVolume',
    'immunityPillAffectsHouse',
    'heroHouseImmunity',
    'randomizePowerPills',
    'queueSlowdownAfterOverdrive',
    'pauseAtLevelStart',
    'confirmRestart',
    'difficulty',
    'ghostSpeed',
    'ghostAggression',
    'pillVisibility',
    'gameSpeed',
    'startingLevel',
    'extraLives',
  ];
  for (const key of gameplayKeys) {
    draftPrefs[key] = DEFAULT_PREFS[key];
  }
  syncPrefsModalInputs();
  setPrefsStatus('Gameplay settings reset in preview (click Apply to save)');
}

function resetPrefsToDefault() {
  stopKeyCapture();
  draftPrefs = { ...DEFAULT_PREFS, keybinds: { ...DEFAULT_KEYBINDS } };
  resetThemeToDefault({ silent: true });
  syncPrefsModalInputs();
  updateThemePreview();
  setPrefsStatus('Defaults restored in preview (high score kept)');
}

function exportSettings() {
  const payload = {
    version: STORAGE.SETTINGS_SCHEMA_VERSION,
    prefs: { ...prefs, keybinds: { ...prefs.keybinds } },
    theme: themeManager.getState(),
  };
  const blob = new window.Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'neon-maze-chase-settings.json';
  document.body.appendChild(link);
  link.click();
  link.remove();
  if (exportUrlTimerId !== null) window.clearTimeout(exportUrlTimerId);
  exportUrlTimerId = window.setTimeout(() => {
    exportUrlTimerId = null;
    window.URL.revokeObjectURL(url);
  }, 1000);
  setPrefsStatus('Applied settings exported');
}

async function importSettingsFile(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const migrated = migrateSettingsPayload(JSON.parse(text));
    if (!migrated) {
      throw new Error('Invalid settings payload');
    }
    if (migrated.unsupported) {
      setPrefsStatus(`Unsupported settings version (v${migrated.version}) — existing settings kept`, true);
      return;
    }
    if (!migrated.prefs && !migrated.theme) {
      throw new Error('Missing settings data');
    }
    if (migrated.prefs) {
      draftPrefs = sanitizePrefs(migrated.prefs);
    }
    if (migrated.theme) {
      draftThemeState = cloneThemeState(migrated.theme);
    }
    syncPrefsModalInputs();
    updateThemePreview();
    setPrefsStatus(
      migrated.migratedFrom < STORAGE.SETTINGS_SCHEMA_VERSION
        ? `Migrated v${migrated.migratedFrom} settings into preview (click Apply to save)`
        : 'Settings imported into preview (click Apply to save)'
    );
  } catch {
    setPrefsStatus('Invalid settings file — existing settings kept', true);
  }
}

function isRunInProgress() {
  return !state.gameOver && (state.score > 0 || state.level > prefs.startingLevel || !state.paused);
}

function openRestartConfirmModal() {
  if (!restartConfirmUi.modal) return;
  wasPausedBeforeModal = state.paused;
  if (!state.gameOver) state.paused = true;
  prepareModalOpen(restartConfirmUi.modal, restartConfirmUi.confirmBtn);
}

function closeRestartConfirmModal() {
  if (!restartConfirmUi.modal || restartConfirmUi.modal.hidden) return;
  finalizeModalClose(restartConfirmUi.modal);
  if (!state.gameOver) state.paused = wasPausedBeforeModal;
}

function confirmRestartAction() {
  if (restartConfirmUi.modal) finalizeModalClose(restartConfirmUi.modal);
  restartGame();
}

function requestRestart() {
  if (prefs.confirmRestart && isRunInProgress()) {
    openRestartConfirmModal();
    return;
  }
  restartGame();
}

function onFontFamilyChange() {
  if (draftPrefs && prefsUi.fontSelect) {
    draftPrefs.fontFamily = prefsUi.fontSelect.value;
    updateThemePreview();
    updateUnsavedIndicator();
  }
}

function onThemeModeChange() {
  const mode = prefsUi.themeModeSelect?.value;
  if (!draftThemeState || (mode !== 'system' && mode !== 'dark' && mode !== 'light')) return;
  draftThemeState.mode = mode;
  syncThemeInputs();
  updateThemePreview();
  updateUnsavedIndicator();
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
  updateUnsavedIndicator();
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
  updateUnsavedIndicator();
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
  updateUnsavedIndicator();
}

function onContrastSuggest() {
  const suggested = prefsUi.contrastSuggestBtn?.dataset.suggested;
  if (!suggested || !draftThemeState) return;
  const scheme = getDraftActiveScheme();
  draftThemeState.preset = 'custom';
  draftThemeState.customColors[scheme].text = suggested;
  syncThemeInputs();
  updateThemePreview();
  updateUnsavedIndicator();
}

function onClearHighScore() {
  clearHighScore();
  state.highScore = 0;
  state.newRecordThisRun = false;
  updateHud();
  setPrefsStatus('High score cleared');
}

function trapModalTab(event) {
  const activeModal = getActiveModal();
  if (!activeModal) return false;
  const focusables = getModalFocusableElements(activeModal);
  if (focusables.length === 0) {
    event.preventDefault();
    return true;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || !activeModal.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !activeModal.contains(active))) {
    event.preventDefault();
    first.focus();
  }
  return true;
}

function togglePrefsModal() {
  if (isPrefsOpen()) closePrefsModal();
  else openPrefsModal();
}

function matchesBoundKey(event, boundKey) {
  if (!boundKey) return false;
  if (boundKey.length === 1) return event.key.toLowerCase() === boundKey.toLowerCase();
  return event.key === boundKey;
}

function onGlobalKeyDown(event) {
  audio.unlock();
  if (event.repeat || event.altKey) return;

  const hasPrimaryModifier = event.ctrlKey || event.metaKey;

  if (capturingAction && isPrefsOpen()) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      stopKeyCapture();
      syncKeybindButtons();
      return;
    }
    if (hasPrimaryModifier || event.key === 'Shift' || event.key === 'Control' || event.key === 'Meta') {
      return;
    }
    const nextKey = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (draftPrefs?.keybinds) {
      const prevKey = draftPrefs.keybinds[capturingAction];
      for (const [act, val] of Object.entries(draftPrefs.keybinds)) {
        if (act !== capturingAction && val.toLowerCase() === nextKey.toLowerCase()) {
          draftPrefs.keybinds[act] = prevKey;
        }
      }
      draftPrefs.keybinds[capturingAction] = nextKey;
    }
    stopKeyCapture();
    syncKeybindButtons();
    updateUnsavedIndicator();
    return;
  }

  if (event.key === 'Tab' && isAnyModalOpen()) {
    trapModalTab(event);
    return;
  }

  if (event.key === 'Escape' && !hasPrimaryModifier) {
    if (isRestartConfirmOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeRestartConfirmModal();
      return;
    }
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
    if (isStatsOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeStatsModal();
      return;
    }
    if (isPrefsOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closePrefsModal();
      return;
    }
  }

  if (shouldYieldKeyToFocusedControl(event.target, event.key)) return;

  if (event.key === 'Escape' && !hasPrimaryModifier) {
    if (state.gameOver || state.levelClearMs > 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (state.paused) {
      resumeFromPause();
    } else {
      pauseGame();
    }
    return;
  }

  if (!hasPrimaryModifier && matchesBoundKey(event, prefs.keybinds.help)) {
    if (isPrefsOpen() || isTutorialOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleHelpModal();
    return;
  }

  if (!hasPrimaryModifier && matchesBoundKey(event, prefs.keybinds.settings)) {
    if (isHelpOpen() || isTutorialOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    togglePrefsModal();
    return;
  }

  if (!hasPrimaryModifier && matchesBoundKey(event, prefs.keybinds.restart)) {
    if (isRestartConfirmOpen()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      confirmRestartAction();
      return;
    }
    if (isAnyModalOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    requestRestart();
    return;
  }

  if (!hasPrimaryModifier && matchesBoundKey(event, prefs.keybinds.fullscreen)) {
    if (isAnyModalOpen()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    toggleFullscreen();
    return;
  }

  if (isRestartConfirmOpen() && event.key === 'Enter' && !hasPrimaryModifier) {
    if (event.target?.tagName === 'BUTTON') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    confirmRestartAction();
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
    pauseGame();
  }
}

function cleanup() {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (announceRafId !== null) {
    window.cancelAnimationFrame(announceRafId);
    announceRafId = null;
  }
  if (exportUrlTimerId !== null) {
    window.clearTimeout(exportUrlTimerId);
    exportUrlTimerId = null;
  }
  if (stageObserver) {
    stageObserver.disconnect();
    stageObserver = null;
  }
  while (cleanupHandlers.length > 0) {
    const off = cleanupHandlers.pop();
    off();
  }
  state.input?.destroy();
  state.input = null;
  themeManager.destroy();
  audio.destroy();
}

function init() {
  if (!canvas || !ctx) return;
  cleanup();
  syncCanvasSize();
  addManagedListener(window, 'keydown', onGlobalKeyDown);
  state.input = createInput(gameShell ?? canvas, {
    onTogglePause: () => {
      if (state.gameOver || state.levelClearMs > 0 || isAnyModalOpen()) return;
      if (state.paused) {
        resumeFromPause();
      } else {
        pauseGame();
      }
    },
    onConfirmStart: () => {
      if (state.paused && !state.gameOver && state.levelClearMs === 0 && !isAnyModalOpen()) {
        resumeFromPause();
      }
    },
    onRestart: () => {
      if (isAnyModalOpen()) return;
      requestRestart();
    },
    onDirectionInput: () => {
      if (state.awaitingLevelStart && !state.gameOver && state.levelClearMs === 0 && !isAnyModalOpen()) {
        resumeFromPause();
      }
    },
    onGamepadChange: ({ connected, id }) => {
      updateGamepadStatus();
      announceGameEvent(
        connected
          ? `Gamepad connected: ${id || 'Controller'}.`
          : 'Gamepad disconnected. Keyboard and touch controls remain active.'
      );
    },
    isBlocked: isAnyModalOpen,
    keybinds: prefs.keybinds,
    touchMode: prefs.touchMode,
    swipeSensitivity: prefs.swipeSensitivity,
    gamepadVibration: prefs.gamepadVibration,
  });
  for (const btn of touchDpadButtons) {
    let lastPointerDownAt = 0;
    const activateDpad = () => {
      if (isAnyModalOpen()) return;
      audio.unlock();
      state.input?.triggerDirection(btn.dataset.dpadDir);
    };
    addManagedListener(btn, 'pointerdown', (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      lastPointerDownAt = performance.now();
      activateDpad();
    });
    addManagedListener(btn, 'keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        lastPointerDownAt = 0;
      }
    });
    addManagedListener(btn, 'click', (event) => {
      if (
        event.detail > 0 ||
        (lastPointerDownAt > 0 && performance.now() - lastPointerDownAt < 600)
      ) {
        lastPointerDownAt = 0;
        return;
      }
      lastPointerDownAt = 0;
      activateDpad();
    });
  }
  syncTouchDpadVisibility();
  syncControlHints();
  if (state.runStarted) recordRunStartIfNeeded();
  updateHud();
  syncAudioUi();
  applyFontFamily(prefs.fontFamily);
  applyGhostStyle(prefs.ghostStyle);
  applyGhostPalette(prefs.ghostPalette);
  applyGlowIntensity(prefs.glowIntensity);
  applyAnimationMode(prefs.animationMode);
  const onReducedMotionChange = () => {
    if (prefs.animationMode === 'system') applyAnimationMode('system');
  };
  prefersReducedMotionQuery.addEventListener('change', onReducedMotionChange);
  cleanupHandlers.push(() => prefersReducedMotionQuery.removeEventListener('change', onReducedMotionChange));
  applyUiScale(prefs.uiScale);
  addManagedListener(window, 'resize', () => {
    window.requestAnimationFrame(() => {
      syncCanvasSize();
      updateThemePreview();
    });
  });
  if (stageEl && typeof window.ResizeObserver === 'function') {
    stageObserver = new window.ResizeObserver(() => {
      syncCanvasSize();
    });
    stageObserver.observe(stageEl);
  }
  addManagedListener(window, 'orientationchange', () => {
    window.requestAnimationFrame(() => {
      syncCanvasSize();
      updateThemePreview();
    });
  });
  const pauseForBackground = () => {
    if (!state.paused && !state.gameOver && state.levelClearMs === 0) {
      pauseGame();
    }
    lastTimestamp = null;
    updateHud();
    renderer.render(state);
    audio.suspend();
  };
  addManagedListener(document, 'visibilitychange', () => {
    if (document.hidden) {
      pauseForBackground();
    } else {
      audio.resume();
    }
  });
  addManagedListener(window, 'pagehide', (event) => {
    pauseForBackground();
    if (!event.persisted) {
      cleanup();
    }
  });
  addManagedListener(canvas, 'click', onCanvasTap);
  addManagedListener(hud.soundToggle, 'click', onHudSoundToggle);
  addManagedListener(hud.volumeSlider, 'input', onHudVolumeInput);
  addManagedListener(hud.restartBtn, 'click', requestRestart);
  addManagedListener(hud.fullscreenBtn, 'click', toggleFullscreen);
  addManagedListener(document, 'fullscreenchange', () => {
    syncFullscreenUi();
    syncCanvasSize();
    updateThemePreview();
  });
  syncFullscreenUi();
  addManagedListener(restartConfirmUi.confirmBtn, 'click', confirmRestartAction);
  addManagedListener(restartConfirmUi.cancelBtn, 'click', closeRestartConfirmModal);
  addManagedListener(restartConfirmUi.modal, 'click', (event) => {
    if (event.target === restartConfirmUi.modal) closeRestartConfirmModal();
  });
  addManagedListener(helpUi.openBtn, 'click', openHelpModal);
  addManagedListener(helpUi.closeBtn, 'click', closeHelpModal);
  addManagedListener(helpUi.modal, 'click', (event) => {
    if (event.target === helpUi.modal) closeHelpModal();
  });
  addManagedListener(statsUi.openBtn, 'click', openStatsModal);
  addManagedListener(statsUi.closeBtn, 'click', closeStatsModal);
  addManagedListener(statsUi.resetBtn, 'click', onResetStats);
  addManagedListener(statsUi.modal, 'click', (event) => {
    if (event.target === statsUi.modal) closeStatsModal();
  });
  addManagedListener(helpUi.replayBtn, 'click', () => {
    if (helpUi.modal) finalizeModalClose(helpUi.modal, { restoreFocus: false });
    openTutorialModal({ preservePauseState: false });
  });
  addManagedListener(tutorialUi.skipBtn, 'click', () => closeTutorialModal({ markSeen: true }));
  addManagedListener(tutorialUi.nextBtn, 'click', advanceTutorialStep);
  addManagedListener(prefsUi.openBtn, 'click', openPrefsModal);
  prefsUi.tabs.forEach((tab, index) => {
    addManagedListener(tab, 'click', () => activatePrefsTab(tab.id));
    addManagedListener(tab, 'keydown', (event) => {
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
  addManagedListener(prefsUi.gridSelect, 'change', onGridSelectChange);
  addManagedListener(prefsUi.gridCustomInput, 'input', () => {
    syncApplyButtonLabel();
    updateUnsavedIndicator();
  });
  addManagedListener(prefsUi.livesSelect, 'change', () => {
    if (draftPrefs && prefsUi.livesSelect) {
      draftPrefs.startingLives = readDraftStartingLives();
      draftPrefs.difficulty = detectMatchingDifficulty(draftPrefs);
      if (prefsUi.difficultySelect) prefsUi.difficultySelect.value = draftPrefs.difficulty;
    }
    syncApplyButtonLabel();
    updateUnsavedIndicator();
  });
  addManagedListener(prefsUi.difficultySelect, 'change', () => {
    if (prefsUi.difficultySelect) {
      applyDifficultyPresetToDraft(prefsUi.difficultySelect.value);
    }
  });
  const onAdvancedGameplayChange = () => {
    if (!draftPrefs) return;
    if (prefsUi.ghostSpeedSelect) draftPrefs.ghostSpeed = Number(prefsUi.ghostSpeedSelect.value) || 1;
    if (prefsUi.ghostAggressionSelect) draftPrefs.ghostAggression = prefsUi.ghostAggressionSelect.value;
    if (prefsUi.pillVisibilitySelect) draftPrefs.pillVisibility = prefsUi.pillVisibilitySelect.value;
    if (prefsUi.gameSpeedSelect) draftPrefs.gameSpeed = Number(prefsUi.gameSpeedSelect.value) || 1;
    draftPrefs.startingLevel = readDraftStartingLevel();
    if (prefsUi.extraLivesToggle) draftPrefs.extraLives = getToggleState(prefsUi.extraLivesToggle);
    if (prefsUi.queueSlowdown) {
      draftPrefs.queueSlowdownAfterOverdrive = getToggleState(prefsUi.queueSlowdown);
    }
    draftPrefs.difficulty = detectMatchingDifficulty(draftPrefs);
    if (prefsUi.difficultySelect) prefsUi.difficultySelect.value = draftPrefs.difficulty;
    draftPrefs.accessibilityPreset = detectMatchingAccessibilityPreset(draftPrefs);
    if (prefsUi.accessibilityPresetSelect) {
      prefsUi.accessibilityPresetSelect.value = draftPrefs.accessibilityPreset;
      syncAccessibilityPresetDesc(draftPrefs.accessibilityPreset);
    }
    syncApplyButtonLabel();
    updateUnsavedIndicator();
  };
  addManagedListener(prefsUi.ghostSpeedSelect, 'change', onAdvancedGameplayChange);
  addManagedListener(prefsUi.ghostAggressionSelect, 'change', onAdvancedGameplayChange);
  addManagedListener(prefsUi.pillVisibilitySelect, 'change', onAdvancedGameplayChange);
  addManagedListener(prefsUi.gameSpeedSelect, 'change', onAdvancedGameplayChange);
  addManagedListener(prefsUi.startingLevelSelect, 'change', onAdvancedGameplayChange);
  addManagedListener(prefsUi.extraLivesToggle, 'click', (event) => {
    onToggleButtonClick(event);
    onAdvancedGameplayChange();
  });
  for (const btn of prefsUi.keybindButtons) {
    addManagedListener(btn, 'click', () => {
      const action = btn.dataset.keyAction;
      if (!action) return;
      capturingAction = capturingAction === action ? null : action;
      syncKeybindButtons();
    });
  }
  addManagedListener(prefsUi.keysResetBtn, 'click', () => {
    stopKeyCapture();
    if (draftPrefs) draftPrefs.keybinds = { ...DEFAULT_KEYBINDS };
    syncKeybindButtons();
    updateUnsavedIndicator();
  });
  addManagedListener(prefsUi.touchModeSelect, 'change', updateUnsavedIndicator);
  addManagedListener(prefsUi.dpadPositionSelect, 'change', updateUnsavedIndicator);
  addManagedListener(prefsUi.dpadSizeSelect, 'change', updateUnsavedIndicator);
  addManagedListener(prefsUi.swipeSensitivitySelect, 'change', updateUnsavedIndicator);
  addManagedListener(prefsUi.gamepadStyleSelect, 'change', updateUnsavedIndicator);
  addManagedListener(prefsUi.gamepadVibrationToggle, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.soundEnabled, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.soundVolume, 'input', onModalVolumeInput);
  addManagedListener(prefsUi.musicEnabled, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.musicVolume, 'input', onModalMusicVolumeInput);
  addManagedListener(prefsUi.gameplayResetBtn, 'click', resetGameplayToDefault);
  addManagedListener(prefsUi.immunityPill, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.heroHouseImmunity, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.randomizePills, 'click', (event) => {
    onToggleButtonClick(event);
    syncApplyButtonLabel();
  });
  addManagedListener(prefsUi.queueSlowdown, 'click', (event) => {
    onToggleButtonClick(event);
    onAdvancedGameplayChange();
  });
  addManagedListener(prefsUi.pauseLevelStartCheckbox, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.confirmRestart, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.themeModeSelect, 'change', onThemeModeChange);
  addManagedListener(prefsUi.themePresetSelect, 'change', onThemePresetChange);
  addManagedListener(prefsUi.fontSelect, 'change', onFontFamilyChange);
  addManagedListener(prefsUi.colorBgInput, 'input', onCustomColorInput);
  addManagedListener(prefsUi.colorTextInput, 'input', onCustomColorInput);
  addManagedListener(prefsUi.colorAccentInput, 'input', onCustomColorInput);
  addManagedListener(prefsUi.wallModeSelect, 'change', onWallColorChange);
  addManagedListener(prefsUi.colorWallInput, 'input', onWallColorChange);
  addManagedListener(prefsUi.ghostStyleSelect, 'change', () => {
    if (draftPrefs && prefsUi.ghostStyleSelect) {
      draftPrefs.ghostStyle = prefsUi.ghostStyleSelect.value;
      updateThemePreview();
      updateUnsavedIndicator();
    }
  });
  const syncDraftA11yPreset = () => {
    if (!draftPrefs) return;
    draftPrefs.accessibilityPreset = detectMatchingAccessibilityPreset(draftPrefs);
    if (prefsUi.accessibilityPresetSelect) {
      prefsUi.accessibilityPresetSelect.value = draftPrefs.accessibilityPreset;
      syncAccessibilityPresetDesc(draftPrefs.accessibilityPreset);
    }
  };
  addManagedListener(prefsUi.accessibilityPresetSelect, 'change', () => {
    if (prefsUi.accessibilityPresetSelect) {
      applyAccessibilityPresetToDraft(prefsUi.accessibilityPresetSelect.value);
    }
  });
  addManagedListener(prefsUi.ghostPaletteSelect, 'change', () => {
    if (draftPrefs && prefsUi.ghostPaletteSelect) {
      draftPrefs.ghostPalette = prefsUi.ghostPaletteSelect.value;
      syncDraftA11yPreset();
      updateContrastStatus();
      updateThemePreview();
      updateUnsavedIndicator();
    }
  });
  addManagedListener(prefsUi.glowSelect, 'change', () => {
    if (draftPrefs && prefsUi.glowSelect) {
      draftPrefs.glowIntensity = prefsUi.glowSelect.value;
      syncDraftA11yPreset();
      updateThemePreview();
      updateUnsavedIndicator();
    }
  });
  addManagedListener(prefsUi.animationSelect, 'change', () => {
    if (draftPrefs && prefsUi.animationSelect) {
      draftPrefs.animationMode = prefsUi.animationSelect.value;
      syncDraftA11yPreset();
      updateUnsavedIndicator();
    }
  });
  addManagedListener(prefsUi.uiScaleSelect, 'change', () => {
    if (draftPrefs && prefsUi.uiScaleSelect) {
      draftPrefs.uiScale = Number(prefsUi.uiScaleSelect.value);
      syncDraftA11yPreset();
      updateUnsavedIndicator();
    }
  });
  addManagedListener(prefsUi.screenReaderCuesToggle, 'click', onToggleButtonClick);
  addManagedListener(prefsUi.contrastSuggestBtn, 'click', onContrastSuggest);
  addManagedListener(prefsUi.themeResetBtn, 'click', () => resetThemeToDefault());
  addManagedListener(prefsUi.resetBtn, 'click', resetPrefsToDefault);
  addManagedListener(prefsUi.exportBtn, 'click', exportSettings);
  addManagedListener(prefsUi.importBtn, 'click', () => prefsUi.importInput?.click());
  addManagedListener(prefsUi.importInput, 'change', () => {
    const file = prefsUi.importInput?.files?.[0];
    importSettingsFile(file);
    if (prefsUi.importInput) prefsUi.importInput.value = '';
  });
  addManagedListener(prefsUi.cancelBtn, 'click', closePrefsModal);
  addManagedListener(prefsUi.applyBtn, 'click', applyPrefs);
  addManagedListener(prefsUi.clearBtn, 'click', onClearHighScore);
  if (!hasSeenTutorial()) {
    openTutorialModal();
  }
  rafId = window.requestAnimationFrame(tick);
}

init();
