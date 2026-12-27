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

function isValidHexColor(value) {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim());
}

function sanitizeHexColor(value, fallback) {
  return isValidHexColor(value) ? value.trim() : fallback;
}

export function resolveWallTheme(level, theme, glowFactor, levelThemes) {
  const base =
    theme?.wallColorMode === 'custom' && theme.wallStroke
      ? { wallStroke: theme.wallStroke, wallGlow: theme.wallGlow }
      : levelThemes[(Math.max(1, level) - 1) % levelThemes.length];

  if (glowFactor === 0) {
    return { wallStroke: base.wallStroke, wallGlow: null };
  }
  return {
    wallStroke: base.wallStroke,
    wallGlow: hexToRgba(base.wallStroke, Math.min(0.45, 0.25 * glowFactor)),
  };
}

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

export function hexToRgba(hex, alpha) {
  const { r, g, b } = parseHexRgb(hex);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(2)})`;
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

export function evaluateThemeContrast(theme, { wallStroke, ghostPalette } = {}) {
  if (!theme) return { pass: true, items: [] };
  const mainRatio = getContrastRatio(theme.bg, theme.text);
  const mutedRatio = getContrastRatio(theme.surface, theme.muted);
  const primaryBtnRatio = getContrastRatio(theme.accent, theme.buttonText ?? suggestAccessibleTextColor(theme.accent));
  const outlineBtnRatio = getContrastRatio(theme.surface, theme.accent);
  const buttonRatio = Math.min(primaryBtnRatio, outlineBtnRatio);
  const borderRatio = getContrastRatio(theme.surface, theme.border);
  const hudLabelRatio = getContrastRatio(theme.surface, theme.muted);

  const objectColors = [theme.accent, theme.pillStandard];
  if (wallStroke) objectColors.push(wallStroke);
  if (ghostPalette) {
    objectColors.push(
      ghostPalette.cipher,
      ghostPalette.vector,
      ghostPalette.glitch,
      ghostPalette.proxy
    );
  }
  const gameObjectRatio = Math.min(...objectColors.map((color) => getContrastRatio(theme.bg, color)));

  const items = [
    { id: 'mainText', label: 'Main Text', ratio: mainRatio, threshold: 4.5, pass: mainRatio >= 4.5 },
    { id: 'mutedText', label: 'Muted Text', ratio: mutedRatio, threshold: 4.5, pass: mutedRatio >= 4.5 },
    { id: 'buttonText', label: 'Button Text', ratio: buttonRatio, threshold: 4.5, pass: buttonRatio >= 4.5 },
    { id: 'inputBorders', label: 'Input Borders', ratio: borderRatio, threshold: 3.0, pass: borderRatio >= 3.0 },
    { id: 'hudLabels', label: 'HUD Labels', ratio: hudLabelRatio, threshold: 4.5, pass: hudLabelRatio >= 4.5 },
    { id: 'gameObjects', label: 'Game Objects', ratio: gameObjectRatio, threshold: 3.0, pass: gameObjectRatio >= 3.0 },
  ];

  return {
    pass: items.every((item) => item.pass),
    items,
  };
}

function buildCustomPalette(bgHex, textHex, accentHex) {
  const bgRgb = parseHexRgb(bgHex);
  const textRgb = parseHexRgb(textHex);
  const isLight = relativeLuminance(bgRgb) > 0.45;
  const surfaceRgb = mixRgb(bgRgb, textRgb, isLight ? 0.06 : 0.08);
  const borderRgb = mixRgb(bgRgb, textRgb, isLight ? 0.2 : 0.22);
  const mutedRgb = mixRgb(bgRgb, textRgb, 0.58);
  const pillRgb = mixRgb(bgRgb, textRgb, 0.8);
  const accent = accentHex || (isLight ? '#0284c7' : '#00f0ff');

  return {
    isLight,
    bg: toHex(bgRgb.r, bgRgb.g, bgRgb.b),
    text: toHex(textRgb.r, textRgb.g, textRgb.b),
    surface: toHex(surfaceRgb.r, surfaceRgb.g, surfaceRgb.b),
    border: toHex(borderRgb.r, borderRgb.g, borderRgb.b),
    muted: toHex(mutedRgb.r, mutedRgb.g, mutedRgb.b),
    accent,
    buttonText: suggestAccessibleTextColor(accent),
    gridLine: `rgba(${textRgb.r}, ${textRgb.g}, ${textRgb.b}, ${isLight ? 0.12 : 0.18})`,
    pillStandard: toHex(pillRgb.r, pillRgb.g, pillRgb.b),
    overlayBg: `rgba(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}, ${isLight ? 0.8 : 0.78})`,
    backdrop: `rgba(${bgRgb.r}, ${bgRgb.g}, ${bgRgb.b}, 0.82)`,
  };
}

export function createDefaultThemeState() {
  return {
    mode: 'system',
    preset: 'classic',
    wallColorMode: 'auto',
    wallCustomColor: {
      dark: '#00f0ff',
      light: '#0284c7',
    },
    customColors: {
      dark: { bg: '#000000', text: '#e2e8f0', accent: '#00f0ff' },
      light: { bg: '#ffffff', text: '#0f172a', accent: '#0284c7' },
    },
  };
}

export function cloneThemeState(source) {
  const base = createDefaultThemeState();
  if (!source || typeof source !== 'object' || Array.isArray(source)) return base;
  return {
    mode: source.mode === 'dark' || source.mode === 'light' ? source.mode : 'system',
    preset: source.preset === 'custom' || THEME_PRESETS[source.preset] ? source.preset : 'classic',
    wallColorMode: source.wallColorMode === 'custom' ? 'custom' : 'auto',
    wallCustomColor: {
      dark: sanitizeHexColor(source.wallCustomColor?.dark, base.wallCustomColor.dark),
      light: sanitizeHexColor(source.wallCustomColor?.light, base.wallCustomColor.light),
    },
    customColors: {
      dark: {
        bg: sanitizeHexColor(source.customColors?.dark?.bg, base.customColors.dark.bg),
        text: sanitizeHexColor(source.customColors?.dark?.text, base.customColors.dark.text),
        accent: sanitizeHexColor(source.customColors?.dark?.accent, base.customColors.dark.accent),
      },
      light: {
        bg: sanitizeHexColor(source.customColors?.light?.bg, base.customColors.light.bg),
        text: sanitizeHexColor(source.customColors?.light?.text, base.customColors.light.text),
        accent: sanitizeHexColor(source.customColors?.light?.accent, base.customColors.light.accent),
      },
    },
  };
}

function getSchemeForMode(mode, mediaQuery) {
  if (mode === 'dark' || mode === 'light') return mode;
  return mediaQuery && !mediaQuery.matches ? 'light' : 'dark';
}

function resolveThemeFromState(themeState, scheme) {
  let base;
  if (themeState.preset === 'custom') {
    const custom = themeState.customColors[scheme];
    base = buildCustomPalette(custom.bg, custom.text, custom.accent);
  } else {
    const presetEntry = THEME_PRESETS[themeState.preset] ?? THEME_PRESETS.classic;
    const entry = presetEntry[scheme];
    const accent = themeState.customColors[scheme].accent || entry.accent;
    base = {
      isLight: scheme === 'light',
      ...entry,
      accent,
      buttonText: suggestAccessibleTextColor(accent),
    };
  }

  const wallStroke =
    themeState.wallColorMode === 'custom' ? themeState.wallCustomColor[scheme] : null;
  const wallGlow = wallStroke ? hexToRgba(wallStroke, 0.25) : null;

  return {
    ...base,
    wallColorMode: themeState.wallColorMode,
    wallStroke,
    wallGlow,
  };
}

export function createThemeManager({ onChange } = {}) {
  const mediaQuery = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : null;

  let state = createDefaultThemeState();

  function getActiveScheme(mode = state.mode) {
    return getSchemeForMode(mode, mediaQuery);
  }

  function resolveTheme() {
    return resolveThemeFromState(state, getActiveScheme());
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
    rootStyle.setProperty('--btn-text', resolved.buttonText);
    rootStyle.setProperty('--backdrop', resolved.backdrop);
    onChange?.(resolved);
    return resolved;
  }

  function handleMediaChange() {
    if (state.mode === 'system') {
      applyTheme();
    } else {
      onChange?.(resolveTheme());
    }
  }

  mediaQuery?.addEventListener?.('change', handleMediaChange);

  return {
    getState: () => ({
      ...cloneThemeState(state),
      activeScheme: getActiveScheme(),
    }),
    getActiveScheme: (mode) => getActiveScheme(mode),
    resolveForState: (draftState) => {
      const normalized = cloneThemeState(draftState);
      return resolveThemeFromState(normalized, getActiveScheme(normalized.mode));
    },
    getResolved: resolveTheme,
    setState(nextState) {
      state = cloneThemeState(nextState);
      return applyTheme();
    },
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
        state.customColors.dark = { bg: entry.dark.bg, text: entry.dark.text, accent: entry.dark.accent };
        state.customColors.light = { bg: entry.light.bg, text: entry.light.text, accent: entry.light.accent };
      }
      applyTheme();
    },
    setCustomColors(scheme, { bg, text, accent }) {
      const target = scheme === 'light' ? 'light' : 'dark';
      if (bg || text) state.preset = 'custom';
      if (bg) state.customColors[target].bg = bg;
      if (text) state.customColors[target].text = text;
      if (accent) state.customColors[target].accent = accent;
      applyTheme();
    },
    setWallColor(mode, color) {
      if (mode === 'auto' || mode === 'custom') {
        state.wallColorMode = mode;
      }
      if (color) {
        const scheme = getActiveScheme();
        state.wallCustomColor[scheme] = color;
      }
      applyTheme();
    },
    resetCustomizations() {
      state = createDefaultThemeState();
      applyTheme();
    },
    apply: applyTheme,
    destroy: () => {
      mediaQuery?.removeEventListener?.('change', handleMediaChange);
    },
  };
}
