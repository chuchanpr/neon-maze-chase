export const GRID = Object.freeze({
  COLS: 21,
  ROWS: 21,
  LOGICAL_SIZE: 630,
  PRESETS: Object.freeze([15, 21, 25]),
  MIN_CUSTOM_SIZE: 15,
  MAX_CUSTOM_SIZE: 35,
});

export const SPEEDS = Object.freeze({
  HERO_TILES_PER_SEC: 6.0,
  GHOST_TILES_PER_SEC: 5.6,
  GHOST_LEVEL_STEP: 0.15,
  GHOST_MAX_BONUS: 1.2,
  GHOST_RETURN_MULTIPLIER: 0.5,
  GHOST_VULNERABLE_MULTIPLIER: 0.5,
  GHOST_SLOWDOWN_MULTIPLIER: 0.5,
  GHOST_SPEED_MULTIPLIERS: Object.freeze({
    cipher: 1.0,
    vector: 0.92,
    glitch: 0.86,
    proxy: 0.8,
  }),
});

export const TIMINGS = Object.freeze({
  POWER_PILL_DURATION_MS: 8000,
  POWER_PILL_LEVEL_STEP_MS: 350,
  MIN_POWER_PILL_DURATION_MS: 4500,
  POWER_PILL_WARNING_MS: 2000,
  GHOST_RELEASE_INTERVAL_MS: 3000,
  GHOST_COOLDOWN_MS: 3000,
  SPECIAL_PILL_DURATION_MS: 10000,
  SPECIAL_PILL_WARNING_MS: 2000,
  STAR_SPAWN_MIN_MS: 12000,
  STAR_SPAWN_MAX_MS: 22000,
  LIFE_SPAWN_MIN_MS: 6000,
  LIFE_SPAWN_MAX_MS: 18000,
  SLOWDOWN_DURATION_MS: 8000,
  SLOWDOWN_SPAWN_MIN_MS: 14000,
  SLOWDOWN_SPAWN_MAX_MS: 24000,
  HERO_RESUME_ANIM_MS: 2000,
  MAX_DT_SEC: 0.05,
});

export const SCORING = Object.freeze({
  STANDARD_PILL: 10,
  POWER_PILL: 50,
  BONUS_PILL: 150,
  STAR_PILL: 300,
  SLOWDOWN_PILL: 100,
  GHOST_COMBO: Object.freeze([200, 400, 800, 1600]),
  INITIAL_LIVES: 2,
  MIN_LIVES: 1,
  MAX_START_LIVES: 5,
  MAX_LIVES: 9,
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
  PILL_STAR: '#f472b6',
  PILL_LIFE: '#4ade80',
  PILL_SLOWDOWN: '#60a5fa',
  WARP_PORTAL: '#a78bfa',
  TEXT: '#e2e8f0',
  LEVEL_THEMES: Object.freeze([
    Object.freeze({ wallStroke: '#00f0ff', wallGlow: 'rgba(0, 240, 255, 0.25)' }),
    Object.freeze({ wallStroke: '#38bdf8', wallGlow: 'rgba(56, 189, 248, 0.24)' }),
    Object.freeze({ wallStroke: '#a78bfa', wallGlow: 'rgba(167, 139, 250, 0.24)' }),
    Object.freeze({ wallStroke: '#f472b6', wallGlow: 'rgba(244, 114, 182, 0.22)' }),
    Object.freeze({ wallStroke: '#34d399', wallGlow: 'rgba(52, 211, 153, 0.22)' }),
  ]),
});

export const STORAGE = Object.freeze({
  HIGH_SCORE_COOKIE: 'nmc_high_score',
  COOKIE_MAX_AGE_SEC: 31536000,
  SETTINGS_KEY: 'nmc_settings',
  SETTINGS_SCHEMA_VERSION: 2,
  STATS_KEY: 'nmc_stats',
  STATS_SCHEMA_VERSION: 1,
});

export const AUDIO = Object.freeze({
  DEFAULT_ENABLED: true,
  DEFAULT_VOLUME: 0.6,
  DEFAULT_MUSIC_ENABLED: false,
  DEFAULT_MUSIC_VOLUME: 0.35,
});

export const FONT_PRESETS = Object.freeze({
  'google-sans': '"Google Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  monospace: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  'sans-serif': 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  serif: 'Georgia, Cambria, "Times New Roman", Times, serif',
  'system-ui': 'system-ui, sans-serif',
});

export const COLOR_PALETTES = Object.freeze({
  classic: Object.freeze({
    label: 'Classic Neon',
    cipher: COLORS.GHOST_CIPHER,
    vector: COLORS.GHOST_VECTOR,
    glitch: COLORS.GHOST_GLITCH,
    proxy: COLORS.GHOST_PROXY,
    vulnerable: COLORS.GHOST_VULNERABLE,
    pillBonus: COLORS.PILL_BONUS,
    pillStar: COLORS.PILL_STAR,
    pillLife: COLORS.PILL_LIFE,
    pillSlowdown: COLORS.PILL_SLOWDOWN,
    hudYellow: '#facc15',
    hudGreen: '#4ade80',
    hudBlue: '#38bdf8',
    hudRed: '#f87171',
  }),
  pastel: Object.freeze({
    label: 'Pastel',
    cipher: '#fb7185',
    vector: '#c084fc',
    glitch: '#fcd34d',
    proxy: '#86efac',
    vulnerable: '#7dd3fc',
    pillBonus: '#fde68a',
    pillStar: '#f9a8d4',
    pillLife: '#86efac',
    pillSlowdown: '#93c5fd',
    hudYellow: '#fde047',
    hudGreen: '#86efac',
    hudBlue: '#7dd3fc',
    hudRed: '#fda4af',
  }),
  'high-contrast': Object.freeze({
    label: 'High Contrast',
    cipher: '#ff1744',
    vector: '#d500f9',
    glitch: '#ffea00',
    proxy: '#00e676',
    vulnerable: '#00b0ff',
    pillBonus: '#ffea00',
    pillStar: '#ff4081',
    pillLife: '#00e676',
    pillSlowdown: '#40c4ff',
    hudYellow: '#ffea00',
    hudGreen: '#00e676',
    hudBlue: '#00b0ff',
    hudRed: '#ff1744',
  }),
  colorblind: Object.freeze({
    label: 'Colorblind-Safe',
    cipher: '#d55e00',
    vector: '#cc79a7',
    glitch: '#f0e442',
    proxy: '#009e73',
    vulnerable: '#56b4e9',
    pillBonus: '#e69f00',
    pillStar: '#cc79a7',
    pillLife: '#009e73',
    pillSlowdown: '#56b4e9',
    hudYellow: '#e69f00',
    hudGreen: '#009e73',
    hudBlue: '#56b4e9',
    hudRed: '#d55e00',
  }),
});

export const GHOST_PALETTES = COLOR_PALETTES;

export const GHOST_STYLES = Object.freeze({
  classic: 'Classic',
  scalloped: 'Retro Scalloped',
  'neon-ring': 'Neon Ring',
});

export const ACCESSIBILITY_PRESETS = Object.freeze({
  standard: Object.freeze({
    label: 'Standard',
    description: 'Classic Neon palette, Medium glow, System motion, 100% UI scale, and Normal pills.',
    ghostPalette: 'classic',
    glowIntensity: 'medium',
    animationMode: 'system',
    uiScale: 1,
    pillVisibility: 'normal',
  }),
  'high-contrast': Object.freeze({
    label: 'High Contrast',
    description: 'High Contrast palette, High glow, 115% UI scale, and Enhanced pill visibility.',
    ghostPalette: 'high-contrast',
    glowIntensity: 'high',
    animationMode: 'system',
    uiScale: 1.15,
    pillVisibility: 'enhanced',
  }),
  colorblind: Object.freeze({
    label: 'Colorblind-Safe',
    description: 'Okabe-Ito Colorblind-Safe palette, Medium glow, and Enhanced pill visibility.',
    ghostPalette: 'colorblind',
    glowIntensity: 'medium',
    animationMode: 'system',
    uiScale: 1,
    pillVisibility: 'enhanced',
  }),
  'reduced-motion': Object.freeze({
    label: 'Low Motion',
    description: 'Reduced animations (no strobe/pulse/trails) with Low glow intensity.',
    ghostPalette: 'classic',
    glowIntensity: 'low',
    animationMode: 'reduced',
    uiScale: 1,
    pillVisibility: 'normal',
  }),
});

export const DPAD_POSITIONS = Object.freeze(['center', 'left', 'right']);

export const DPAD_SIZES = Object.freeze(['compact', 'standard', 'large']);

export const GLOW_LEVELS = Object.freeze({
  off: 0,
  low: 0.5,
  medium: 1,
  high: 1.5,
});

export const UI_SCALES = Object.freeze([0.9, 1, 1.15, 1.3]);

export const STARTING_LEVELS = Object.freeze([1, 2, 3, 5]);

export const DIFFICULTY_PRESETS = Object.freeze({
  easy: Object.freeze({
    label: 'Easy',
    ghostSpeed: 0.75,
    ghostAggression: 'low',
    pillVisibility: 'enhanced',
    gameSpeed: 0.75,
    startingLevel: 1,
    startingLives: 3,
    extraLives: true,
    queueSlowdownAfterOverdrive: true,
  }),
  normal: Object.freeze({
    label: 'Normal',
    ghostSpeed: 1,
    ghostAggression: 'normal',
    pillVisibility: 'normal',
    gameSpeed: 1,
    startingLevel: 1,
    startingLives: 2,
    extraLives: true,
    queueSlowdownAfterOverdrive: false,
  }),
  hard: Object.freeze({
    label: 'Hard',
    ghostSpeed: 1.25,
    ghostAggression: 'high',
    pillVisibility: 'normal',
    gameSpeed: 1.25,
    startingLevel: 1,
    startingLives: 2,
    extraLives: false,
    queueSlowdownAfterOverdrive: false,
  }),
});

export const SWIPE_SENSITIVITY_PX = Object.freeze({
  low: 36,
  normal: 24,
  high: 14,
});

export const DEFAULT_KEYBINDS = Object.freeze({
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
  pause: 'p',
  restart: 'r',
  settings: 'o',
  help: '?',
  fullscreen: 'f',
});

export const GAMEPAD_BUTTON_LABELS = Object.freeze({
  generic: Object.freeze({ label: 'Generic', confirm: 'Btn 1', pause: 'Start', restart: 'Btn 4' }),
  xbox: Object.freeze({ label: 'Xbox', confirm: 'A', pause: 'Menu', restart: 'Y' }),
  playstation: Object.freeze({ label: 'PlayStation', confirm: '✕', pause: 'Options', restart: '△' }),
});
