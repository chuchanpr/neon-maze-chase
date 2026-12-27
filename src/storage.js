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
  if (typeof document === 'undefined' || !document.cookie) return 0;

  const prefix = `${STORAGE.HIGH_SCORE_COOKIE}=`;
  const entries = document.cookie.split(';');

  for (const entry of entries) {
    const trimmed = entry.trim();
    if (!trimmed.startsWith(prefix)) continue;

    let raw;
    try {
      raw = decodeURIComponent(trimmed.slice(prefix.length));
    } catch {
      return 0;
    }
    if (!/^\d+$/.test(raw)) return 0;

    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0;
  }

  return 0;
}

export function saveHighScore(score) {
  const normalized = Number.isFinite(score) ? Math.max(0, Math.floor(score)) : 0;
  if (typeof document !== 'undefined') {
    const value = encodeURIComponent(String(normalized));
    document.cookie = `${STORAGE.HIGH_SCORE_COOKIE}=${value}; ${buildCookieAttributes(STORAGE.COOKIE_MAX_AGE_SEC)}`;
  }
  return normalized;
}

export function clearHighScore() {
  if (typeof document === 'undefined') return;
  document.cookie = `${STORAGE.HIGH_SCORE_COOKIE}=; ${buildCookieAttributes(0)}`;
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

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE.SETTINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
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
