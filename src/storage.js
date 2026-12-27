import { STORAGE } from './config.js';

const TUTORIAL_SEEN_KEY = 'nmc_tutorial_seen';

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
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.prefs || raw.theme) {
    return {
      version: 1,
      prefs: raw.prefs && typeof raw.prefs === 'object' && !Array.isArray(raw.prefs) ? raw.prefs : null,
      theme: raw.theme && typeof raw.theme === 'object' && !Array.isArray(raw.theme) ? raw.theme : null,
    };
  }
  // Support legacy flat settings objects
  return { version: 1, prefs: raw, theme: null };
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE.SETTINGS_KEY);
    if (!raw) return null;
    return migrateSettingsPayload(JSON.parse(raw));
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
