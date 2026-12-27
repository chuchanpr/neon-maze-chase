export const THEME_PRESETS = Object.freeze({
  classic: Object.freeze({
    label: 'Classic',
    dark: Object.freeze({
      bg: '#000000',
      text: '#e2e8f0',
      surface: '#0d1224',
      border: '#1e2a4a',
      muted: '#7b8ba8',
      accent: '#00f0ff',
      gridLine: 'rgba(30, 42, 74, 0.45)',
      pillStandard: '#cbd5e1',
      overlayBg: 'rgba(0, 0, 0, 0.78)',
      backdrop: 'rgba(0, 0, 0, 0.82)',
    }),
    light: Object.freeze({
      bg: '#ffffff',
      text: '#0f172a',
      surface: '#f1f5f9',
      border: '#cbd5e1',
      muted: '#475569',
      accent: '#0284c7',
      gridLine: 'rgba(15, 23, 42, 0.12)',
      pillStandard: '#334155',
      overlayBg: 'rgba(255, 255, 255, 0.80)',
      backdrop: 'rgba(255, 255, 255, 0.82)',
    }),
  }),
  'midnight-paper': Object.freeze({
    label: 'Midnight / Paper',
    dark: Object.freeze({
      bg: '#070913',
      text: '#e2e8f0',
      surface: '#0d1224',
      border: '#1e2a4a',
      muted: '#7b8ba8',
      accent: '#00f0ff',
      gridLine: 'rgba(30, 42, 74, 0.45)',
      pillStandard: '#cbd5e1',
      overlayBg: 'rgba(7, 9, 19, 0.78)',
      backdrop: 'rgba(7, 9, 19, 0.82)',
    }),
    light: Object.freeze({
      bg: '#f8fafc',
      text: '#0f172a',
      surface: '#e2e8f0',
      border: '#cbd5e1',
      muted: '#475569',
      accent: '#0284c7',
      gridLine: 'rgba(15, 23, 42, 0.14)',
      pillStandard: '#334155',
      overlayBg: 'rgba(248, 250, 252, 0.82)',
      backdrop: 'rgba(248, 250, 252, 0.82)',
    }),
  }),
  'slate-ivory': Object.freeze({
    label: 'Slate / Ivory',
    dark: Object.freeze({
      bg: '#0f172a',
      text: '#f1f5f9',
      surface: '#1e293b',
      border: '#334155',
      muted: '#94a3b8',
      accent: '#38bdf8',
      gridLine: 'rgba(148, 163, 184, 0.18)',
      pillStandard: '#e2e8f0',
      overlayBg: 'rgba(15, 23, 42, 0.80)',
      backdrop: 'rgba(15, 23, 42, 0.82)',
    }),
    light: Object.freeze({
      bg: '#fffbeb',
      text: '#1c1917',
      surface: '#fef3c7',
      border: '#d6d3d1',
      muted: '#57534e',
      accent: '#0369a1',
      gridLine: 'rgba(28, 25, 23, 0.12)',
      pillStandard: '#292524',
      overlayBg: 'rgba(255, 251, 235, 0.82)',
      backdrop: 'rgba(255, 251, 235, 0.82)',
    }),
  }),
});

function parseHexRgb(hex) {
  if (typeof hex !== 'string') return { r: 0, g: 0, b: 0 };
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 0, g: 0, b: 0 };
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function toHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${[clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixRgb(a, b, ratio) {
  return {
    r: a.r + (b.r - a.r) * ratio,
    g: a.g + (b.g - a.g) * ratio,
    b: a.b + (b.b - a.b) * ratio,
  };
}

function relativeLuminance({ r, g, b }) {
  const channel = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(bgHex, textHex) {
  const l1 = relativeLuminance(parseHexRgb(bgHex));
  const l2 = relativeLuminance(parseHexRgb(textHex));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function suggestAccessibleTextColor(bgHex) {
  const blackRatio = getContrastRatio(bgHex, '#000000');
  const whiteRatio = getContrastRatio(bgHex, '#ffffff');
  return whiteRatio >= blackRatio ? '#ffffff' : '#000000';
}

function buildCustomPalette(bgHex, textHex) {
  const bgRgb = parseHexRgb(bgHex);
  const textRgb = parseHexRgb(textHex);
  const isLight = relativeLuminance(bgRgb) > 0.45;
  const surfaceRgb = mixRgb(bgRgb, textRgb, isLight ? 0.06 : 0.08);
  const borderRgb = mixRgb(bgRgb, textRgb, isLight ? 0.2 : 0.22);
  const mutedRgb = mixRgb(bgRgb, textRgb, 0.58);
  const pillRgb = mixRgb(bgRgb, textRgb, 0.8);

  return {
    isLight,
    bg: toHex(bgRgb.r, bgRgb.g, bgRgb.b),
    text: toHex(textRgb.r, textRgb.g, textRgb.b),
    surface: toHex(surfaceRgb.r, surfaceRgb.g, surfaceRgb.b),
    border: toHex(borderRgb.r, borderRgb.g, borderRgb.b),
    muted: toHex(mutedRgb.r, mutedRgb.g, mutedRgb.b),
    accent: isLight ? '#0284c7' : '#00f0ff',
    gridLine: `rgba(${textRgb.r}, ${textRgb.g}, ${textRgb.b}, ${isLight ? 0.12 : 0.18})`,
    pillStandard: toHex(pillRgb.r, pillRgb.g, pillRgb.b),
    overlayBg: `rgba(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}, ${isLight ? 0.8 : 0.78})`,
    backdrop: `rgba(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}, 0.82)`,
  };
}

export function createThemeManager({ onChange } = {}) {
  const mediaQuery = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  const state = {
    mode: 'system',
    preset: 'classic',
    customColors: {
      dark: { bg: '#000000', text: '#e2e8f0' },
      light: { bg: '#ffffff', text: '#0f172a' },
    },
  };

  function getActiveScheme() {
    if (state.mode === 'dark' || state.mode === 'light') return state.mode;
    return mediaQuery && !mediaQuery.matches ? 'light' : 'dark';
  }

  function resolveTheme() {
    const scheme = getActiveScheme();
    if (state.preset === 'custom') {
      return buildCustomPalette(state.customColors[scheme].bg, state.customColors[scheme].text);
    }
    const presetEntry = THEME_PRESETS[state.preset] ?? THEME_PRESETS.classic;
    return {
      isLight: scheme === 'light',
      ...presetEntry[scheme],
    };
  }

  function applyTheme() {
    const resolved = resolveTheme();
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--bg', resolved.bg);
    rootStyle.setProperty('--surface', resolved.surface);
    rootStyle.setProperty('--border', resolved.border);
    rootStyle.setProperty('--text', resolved.text);
    rootStyle.setProperty('--muted', resolved.muted);
    rootStyle.setProperty('--cyan', resolved.accent);
    rootStyle.setProperty('--backdrop', resolved.backdrop);
    onChange?.(resolved);
    return resolved;
  }

  function handleMediaChange() {
    if (state.mode === 'system') {
      applyTheme();
    }
  }

  mediaQuery?.addEventListener?.('change', handleMediaChange);

  return {
    getState: () => ({
      mode: state.mode,
      preset: state.preset,
      activeScheme: getActiveScheme(),
      customColors: {
        dark: { ...state.customColors.dark },
        light: { ...state.customColors.light },
      },
    }),
    getResolved: resolveTheme,
    setMode(mode) {
      if (mode !== 'system' && mode !== 'dark' && mode !== 'light') return;
      state.mode = mode;
      applyTheme();
    },
    setPreset(preset) {
      if (preset !== 'custom' && !THEME_PRESETS[preset]) return;
      state.preset = preset;
      if (preset !== 'custom') {
        const entry = THEME_PRESETS[preset];
        state.customColors.dark = { bg: entry.dark.bg, text: entry.dark.text };
        state.customColors.light = { bg: entry.light.bg, text: entry.light.text };
      }
      applyTheme();
    },
    setCustomColors(scheme, { bg, text }) {
      const target = scheme === 'light' ? 'light' : 'dark';
      state.preset = 'custom';
      if (bg) state.customColors[target].bg = bg;
      if (text) state.customColors[target].text = text;
      applyTheme();
    },
    apply: applyTheme,
    destroy: () => {
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    },
  };
}
