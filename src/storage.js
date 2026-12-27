import { STORAGE } from './config.js';

const TUTORIAL_SEEN_KEY = 'nmc_tutorial_seen';
const LEGACY_UI_SCALE_MAP = new Map([
  [1.1, 1.15],
  [1.25, 1.3],
]);
const KNOWN_LEGACY_PREF_KEYS = new Set([
  'gridSize',
  'startingLives',
  'soundEnabled',
  'soundVolume',
  'musicEnabled',
  'musicVolume',
  'immunityPillAffectsHouse',
  'heroHouseImmunity',
  'randomizePowerPills',
  'pauseAtLevelStart',
  'confirmRestart',
  'fontFamily',
  'ghostPalette',
  'glowIntensity',
  'animationMode',
  'uiScale',
  'difficulty',
  'ghostSpeed',
  'ghostAggression',
  'pillVisibility',
  'gameSpeed',
  'startingLevel',
  'extraLives',
  'keybinds',
  'touchMode',
  'swipeSensitivity',
  'gamepadStyle',
  'gamepadVibration',
]);

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeMigratedPrefs(rawPrefs) {
  if (!isPlainObject(rawPrefs)) return null;
  const next = { ...rawPrefs };
  if (LEGACY_UI_SCALE_MAP.has(next.uiScale)) {
    next.uiScale = LEGACY_UI_SCALE_MAP.get(next.uiScale);
  }
  if (next.animationMode === undefined && typeof next.reducedMotion === 'boolean') {
    next.animationMode = next.reducedMotion ? 'reduced' : 'system';
  }
  return next;
}

function getCookieBasePath() {
  if (typeof location === 'undefined') return '/';
  const { pathname } = location;
  if (pathname.endsWith('/')) return pathname;
  return pathname.slice(0, pathname.lastIndexOf('/') + 1) || '/';
}

function buildCookieAttributes(maxAgeSec) {
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; Secure' : '';
  return `path=${getCookieBasePath()}; max-age=${maxAgeSec}; SameSite=Lax${secure}`;
}

export function loadHighScore() {
  try {
    if (typeof document === 'undefined' || !document.cookie) return 0;

    const prefix = `${STORAGE.HIGH_SCORE_COOKIE}=`;
    const entries = document.cookie.split(';');

    for (const entry of entries) {
      const trimmed = entry.trim();
      if (!trimmed.startsWith(prefix)) continue;

      const raw = decodeURIComponent(trimmed.slice(prefix.length));
      if (!/^\d+$/.test(raw)) return 0;

      const parsed = Number(raw);
      return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
    }
  } catch {
    return 0;
  }

  return 0;
}

export function saveHighScore(score) {
  const normalized = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  try {
    if (typeof document !== 'undefined') {
      const value = encodeURIComponent(String(normalized));
      document.cookie = `${STORAGE.HIGH_SCORE_COOKIE}=${value}; ${buildCookieAttributes(STORAGE.COOKIE_MAX_AGE_SEC)}`;
    }
  } catch {
    // Ignore cookie errors in restricted contexts
  }
  return normalized;
}

export function clearHighScore() {
  try {
    if (typeof document === 'undefined') return;
    document.cookie = `${STORAGE.HIGH_SCORE_COOKIE}=; ${buildCookieAttributes(0)}`;
  } catch {
    // Ignore cookie errors in restricted contexts
  }
}

export function hasSeenTutorial() {
  try {
    return window.localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialSeen() {
  try {
    window.localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function migrateSettingsPayload(raw) {
  if (!isPlainObject(raw)) return null;
  const currentVersion = STORAGE.SETTINGS_SCHEMA_VERSION;
  if (raw.version !== undefined) {
    if (!Number.isInteger(raw.version) || raw.version < 0) return null;
    if (raw.version > currentVersion) {
      return { unsupported: true, version: raw.version, prefs: null, theme: null };
    }
  }

  if (raw.prefs !== undefined || raw.theme !== undefined) {
    const prefs = normalizeMigratedPrefs(raw.prefs);
    const theme = isPlainObject(raw.theme) ? raw.theme : null;
    if (!prefs && !theme) return null;
    return {
      version: currentVersion,
      migratedFrom: raw.version ?? 1,
      prefs,
      theme,
    };
  }

  const hasKnownKey = Object.keys(raw).some((key) => KNOWN_LEGACY_PREF_KEYS.has(key));
  if (!hasKnownKey) return null;
  return {
    version: currentVersion,
    migratedFrom: 0,
    prefs: normalizeMigratedPrefs(raw),
    theme: null,
  };
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE.SETTINGS_KEY);
    if (!raw) return null;
    const migrated = migrateSettingsPayload(JSON.parse(raw));
    if (!migrated || migrated.unsupported) return null;
    return migrated;
  } catch {
    return null;
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE.SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
