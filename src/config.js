export const GRID = Object.freeze({
  COLS: 21,
  ROWS: 21,
  LOGICAL_SIZE: 630,
});

export const SPEEDS = Object.freeze({
  HERO_TILES_PER_SEC: 6.0,
  GHOST_TILES_PER_SEC: 5.6,
});

export const TIMINGS = Object.freeze({
  POWER_PILL_DURATION_MS: 8000,
  POWER_PILL_WARNING_MS: 2000,
  MAX_DT_SEC: 0.05,
});

export const SCORING = Object.freeze({
  STANDARD_PILL: 10,
  POWER_PILL: 50,
  BONUS_PILL: 150,
  GHOST_COMBO: Object.freeze([200, 400, 800, 1600]),
  INITIAL_LIVES: 3,
});

export const COLORS = Object.freeze({
  BG: '#070913',
  GRID_LINE: 'rgba(30, 42, 74, 0.45)',
  WALL_STROKE: '#00f0ff',
  WALL_GLOW: 'rgba(0, 240, 255, 0.25)',
  HERO: '#00f0ff',
  GHOST_CIPHER: '#ff2e63',
  GHOST_VECTOR: '#e040fb',
  GHOST_GLITCH: '#ffab00',
  GHOST_PROXY: '#76ff03',
  GHOST_VULNERABLE: '#38bdf8',
  PILL_STANDARD: '#cbd5e1',
  PILL_POWER: '#00f0ff',
  PILL_BONUS: '#fbbf24',
  TEXT: '#e2e8f0',
});

export const STORAGE = Object.freeze({
  HIGH_SCORE_COOKIE: 'nmc_high_score',
  COOKIE_MAX_AGE_SEC: 31536000,
});
