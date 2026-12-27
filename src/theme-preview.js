import { COLORS, GLOW_LEVELS } from './config.js';
import { drawGhostShape } from './renderer.js';
import { hexToRgba, resolveWallTheme } from './theme.js';

const PREVIEW_GRID = Object.freeze([
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1],
  [1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
]);

const STANDARD_PILLS = Object.freeze([
  [2, 1],
  [3, 1],
  [5, 1],
  [7, 1],
  [1, 2],
  [1, 3],
  [2, 3],
  [3, 3],
  [5, 3],
  [6, 3],
]);

const POWER_PILLS = Object.freeze([
  [1, 1],
  [7, 3],
]);

export function renderThemePreview(
  canvas,
  theme,
  { glowIntensity = 'medium', ghostPalette = null, ghostStyle = 'classic', level = 1 } = {}
) {
  if (!canvas || !theme) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.floor(rect.width));
  const height = Math.max(1, Math.floor(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.floor(width * dpr);
  const targetH = Math.floor(height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);

  const rows = PREVIEW_GRID.length;
  const cols = PREVIEW_GRID[0].length;
  const cell = Math.min(width / cols, height / rows);
  const offsetX = (width - cols * cell) / 2;
  const offsetY = (height - rows * cell) / 2;

  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < cols; i += 1) {
    const x = Math.round(offsetX + i * cell) + 0.5;
    ctx.moveTo(x, offsetY);
    ctx.lineTo(x, offsetY + rows * cell);
  }
  for (let j = 1; j < rows; j += 1) {
    const y = Math.round(offsetY + j * cell) + 0.5;
    ctx.moveTo(offsetX, y);
    ctx.lineTo(offsetX + cols * cell, y);
  }
  ctx.stroke();

  const glowFactor = GLOW_LEVELS[glowIntensity] ?? GLOW_LEVELS.medium;
  const accent = theme.accent || COLORS.HERO;
  const wallTheme = resolveWallTheme(level, theme, glowFactor, COLORS.LEVEL_THEMES);

  ctx.save();
  if (glowFactor > 1) {
    ctx.shadowColor = wallTheme.wallStroke;
    ctx.shadowBlur = 6;
  }
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (PREVIEW_GRID[y][x] !== 1) continue;
      const px = offsetX + x * cell;
      const py = offsetY + y * cell;
      if (wallTheme.wallGlow) {
        ctx.fillStyle = wallTheme.wallGlow;
        ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
      }
      ctx.strokeStyle = wallTheme.wallStroke;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
    }
  }
  ctx.restore();

  ctx.fillStyle = theme.pillStandard;
  for (const [x, y] of STANDARD_PILLS) {
    ctx.beginPath();
    ctx.arc(
      offsetX + (x + 0.5) * cell,
      offsetY + (y + 0.5) * cell,
      Math.max(2, cell * 0.11),
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  for (const [x, y] of POWER_PILLS) {
    const cx = offsetX + (x + 0.5) * cell;
    const cy = offsetY + (y + 0.5) * cell;
    const r = Math.max(3.5, cell * 0.22);
    if (glowFactor > 0) {
      ctx.strokeStyle = hexToRgba(accent, Math.min(0.8, 0.45 * glowFactor));
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hero (Pulse) at (6, 1)
  const heroX = offsetX + 6.5 * cell;
  const heroY = offsetY + 1.5 * cell;
  const heroR = Math.max(4, cell * 0.34);
  ctx.save();
  if (glowFactor > 1) {
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
  }
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(heroX, heroY);
  ctx.arc(heroX, heroY, heroR, 0.32, Math.PI * 2 - 0.32);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Ghost (Cipher) at (3, 2)
  const ghostX = offsetX + 3.5 * cell;
  const ghostY = offsetY + 2.5 * cell;
  const ghostR = Math.max(4, cell * 0.34);
  const cipherColor = ghostPalette?.cipher ?? COLORS.GHOST_CIPHER;
  drawGhostShape(ctx, ghostX, ghostY, ghostR, cipherColor, ghostStyle);

  const eyeSpread = ghostR * 0.32;
  const eyeR = Math.max(1.5, ghostR * 0.16);
  ctx.fillStyle = ghostStyle === 'neon-ring' ? cipherColor : theme.bg;
  ctx.beginPath();
  ctx.arc(ghostX - eyeSpread, ghostY - ghostR * 0.1, eyeR, 0, Math.PI * 2);
  ctx.arc(ghostX + eyeSpread, ghostY - ghostR * 0.1, eyeR, 0, Math.PI * 2);
  ctx.fill();

  // Vulnerable ghost at (8, 2) showing dashed outline + scared mouth
  const vulnX = offsetX + 8.5 * cell;
  const vulnY = offsetY + 2.5 * cell;
  const vulnColor = ghostPalette?.vulnerable ?? COLORS.GHOST_VULNERABLE;
  ctx.save();
  ctx.strokeStyle = vulnColor;
  ctx.fillStyle = hexToRgba(vulnColor, 0.22);
  ctx.lineWidth = 1.75;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.arc(vulnX, vulnY, ghostR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = vulnColor;
  ctx.beginPath();
  ctx.arc(vulnX - eyeSpread, vulnY - ghostR * 0.1, eyeR, 0, Math.PI * 2);
  ctx.arc(vulnX + eyeSpread, vulnY - ghostR * 0.1, eyeR, 0, Math.PI * 2);
  ctx.fill();

  const mouthY = vulnY + ghostR * 0.34;
  const mouthW = ghostR * 0.45;
  const waveH = Math.max(1.2, ghostR * 0.14);
  ctx.strokeStyle = vulnColor;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(vulnX - mouthW, mouthY);
  ctx.lineTo(vulnX - mouthW * 0.5, mouthY - waveH);
  ctx.lineTo(vulnX, mouthY + waveH);
  ctx.lineTo(vulnX + mouthW * 0.5, mouthY - waveH);
  ctx.lineTo(vulnX + mouthW, mouthY);
  ctx.stroke();
  ctx.restore();
}
