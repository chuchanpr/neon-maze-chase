import { COLORS, GLOW_LEVELS, TIMINGS } from './config.js';
import { PILL, TILE } from './maze.js';
import { hexToRgba, resolveWallTheme } from './theme.js';

function renderGrid(ctx, width, height, cell, cols, rows, theme) {
  ctx.strokeStyle = theme.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < cols; i += 1) {
    const x = Math.round(i * cell) + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let j = 1; j < rows; j += 1) {
    const y = Math.round(j * cell) + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
}

function getGlowFactor(glowIntensity) {
  return GLOW_LEVELS[glowIntensity] ?? GLOW_LEVELS.medium;
}

function renderMaze(ctx, maze, cell, theme, glowFactor) {
  const wallTheme = resolveWallTheme(maze.level, theme, glowFactor, COLORS.LEVEL_THEMES);

  ctx.save();
  if (glowFactor > 1) {
    ctx.shadowColor = wallTheme.wallStroke;
    ctx.shadowBlur = 6;
  }

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const px = x * cell;
      const py = y * cell;
      const tile = maze.grid[y][x];

      if (tile === TILE.WALL) {
        if (wallTheme.wallGlow) {
          ctx.fillStyle = wallTheme.wallGlow;
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        }
        ctx.strokeStyle = wallTheme.wallStroke;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
      } else if (tile === TILE.HUB) {
        ctx.fillStyle = 'rgba(224, 64, 251, 0.14)';
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(224, 64, 251, 0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
      }
    }
  }
  ctx.restore();
}

function renderWarpPortals(ctx, maze, cell, elapsedSec, reducedMotion) {
  if (!maze.warpTunnels) return;
  const alpha = reducedMotion ? 0.75 : 0.55 + 0.35 * Math.sin(elapsedSec * 4.5);
  ctx.save();
  ctx.strokeStyle = COLORS.WARP_PORTAL;
  ctx.fillStyle = `rgba(167, 139, 250, ${(alpha * 0.25).toFixed(2)})`;
  ctx.lineWidth = 2;

  for (const portal of maze.warpTunnels) {
    const px = portal.x * cell;
    const py = portal.y * cell;
    const pad = Math.max(2, cell * 0.12);
    ctx.fillRect(px + pad, py + pad, cell - pad * 2, cell - pad * 2);

    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (portal.edge === 'TOP' || portal.edge === 'BOTTOM') {
      const edgeY = portal.edge === 'TOP' ? py + 2 : py + cell - 2;
      ctx.moveTo(px + pad, edgeY);
      ctx.lineTo(px + cell - pad, edgeY);
    } else {
      const edgeX = portal.edge === 'LEFT' ? px + 2 : px + cell - 2;
      ctx.moveTo(edgeX, py + pad);
      ctx.lineTo(edgeX, py + cell - pad);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawStar(ctx, cx, cy, outerR, innerR) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function isSpecialExpiring(remainingMs, elapsedSec, reducedMotion = false) {
  if (reducedMotion) return false;
  return (
    remainingMs > 0 &&
    remainingMs <= TIMINGS.SPECIAL_PILL_WARNING_MS &&
    Math.floor(elapsedSec * 10) % 2 === 1
  );
}

function renderPills(
  ctx,
  maze,
  cell,
  elapsedSec,
  specialPills,
  theme,
  fontFamily,
  glowFactor,
  reducedMotion,
  palette,
  enhancedPills = false
) {
  const pulse = reducedMotion ? 1 : 0.82 + 0.18 * Math.sin(elapsedSec * 5);
  const pillScale = enhancedPills ? 1.15 : 1;
  const accent = theme.accent || COLORS.PILL_POWER;
  const bonusColor = palette?.pillBonus ?? COLORS.PILL_BONUS;
  const starColor = palette?.pillStar ?? COLORS.PILL_STAR;
  const lifeColor = palette?.pillLife ?? COLORS.PILL_LIFE;
  const slowdownColor = palette?.pillSlowdown ?? COLORS.PILL_SLOWDOWN;
  const enhancedStdStroke = enhancedPills ? hexToRgba(theme.text, 0.35) : null;
  const powerRingStroke = glowFactor > 0 ? hexToRgba(accent, Math.min(0.8, 0.45 * glowFactor)) : null;
  const lifeFill = hexToRgba(lifeColor, 0.2);
  const slowdownFill = hexToRgba(slowdownColor, 0.2);

  for (let y = 0; y < maze.rows; y += 1) {
    for (let x = 0; x < maze.cols; x += 1) {
      const pill = maze.pills[y][x];
      if (pill === PILL.NONE) continue;

      const cx = (x + 0.5) * cell;
      const cy = (y + 0.5) * cell;

      if (pill === PILL.STANDARD) {
        const stdRadius = enhancedPills
          ? Math.max(3, cell * 0.16)
          : Math.max(2, cell * 0.11);
        ctx.fillStyle = theme.pillStandard;
        ctx.beginPath();
        ctx.arc(cx, cy, stdRadius, 0, Math.PI * 2);
        ctx.fill();
        if (enhancedStdStroke) {
          ctx.strokeStyle = enhancedStdStroke;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (pill === PILL.POWER) {
        const radius = Math.max(4, cell * 0.24 * pulse * pillScale);
        if (powerRingStroke) {
          ctx.strokeStyle = powerRingStroke;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, radius + 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();
      } else if (pill === PILL.BONUS) {
        const r = Math.max(4, cell * 0.24 * pulse * pillScale);
        ctx.fillStyle = bonusColor;
        ctx.strokeStyle = theme.text;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pill === PILL.STAR) {
        if (isSpecialExpiring(specialPills?.starRemainingMs ?? 0, elapsedSec, reducedMotion)) continue;
        const outerR = Math.max(5, cell * 0.34 * pulse * pillScale);
        ctx.fillStyle = starColor;
        ctx.strokeStyle = theme.text;
        ctx.lineWidth = 1.25;
        drawStar(ctx, cx, cy, outerR, outerR * 0.45);
        ctx.fill();
        ctx.stroke();
      } else if (pill === PILL.LIFE) {
        if (isSpecialExpiring(specialPills?.lifeRemainingMs ?? 0, elapsedSec, reducedMotion)) continue;
        const r = Math.max(6, cell * 0.34 * pulse * pillScale);
        ctx.fillStyle = lifeFill;
        ctx.strokeStyle = lifeColor;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = lifeColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.max(8, Math.round(cell * 0.34))}px ${fontFamily}`;
        ctx.fillText('+1', cx, cy + 0.5);
      } else if (pill === PILL.SLOWDOWN) {
        if (isSpecialExpiring(specialPills?.slowdownRemainingMs ?? 0, elapsedSec, reducedMotion)) continue;
        const r = Math.max(6, cell * 0.34 * pulse * pillScale);
        ctx.fillStyle = slowdownFill;
        ctx.strokeStyle = slowdownColor;
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = slowdownColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = `700 ${Math.max(7, Math.round(cell * 0.28))}px ${fontFamily}`;
        ctx.fillText('zzz', cx, cy + 0.5);
      }
    }
  }
}

function renderHero(
  ctx,
  hero,
  cell,
  elapsedSec,
  heroResumeAnimMs = 0,
  highlighted = false,
  houseImmune = false,
  theme = null,
  glowFactor = 1,
  reducedMotion = false
) {
  const heroColor = theme?.accent || COLORS.HERO;
  const heroX = (hero.x + 0.5) * cell;
  const heroY = (hero.y + 0.5) * cell;
  const baseRadius = reducedMotion
    ? Math.max(4, cell * 0.32)
    : Math.max(4, cell * 0.32 * (0.9 + 0.1 * Math.sin(elapsedSec * 6)));
  let radius = baseRadius;

  if (highlighted) {
    const pulse = reducedMotion ? 0.5 : 0.5 + 0.5 * Math.sin(elapsedSec * 6);
    ctx.save();
    ctx.fillStyle = hexToRgba(heroColor, 0.18 + 0.12 * pulse);
    ctx.beginPath();
    ctx.arc(heroX, heroY, baseRadius * 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = heroColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(heroX, heroY, baseRadius * (1.55 + 0.2 * pulse), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (heroResumeAnimMs > 0 && !reducedMotion) {
    const t = 1 - Math.max(0, Math.min(1, heroResumeAnimMs / TIMINGS.HERO_RESUME_ANIM_MS));
    radius = baseRadius * (1.65 - 0.65 * t);
    ctx.save();
    ctx.strokeStyle = heroColor;
    ctx.globalAlpha = (1 - t) * 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(heroX, heroY, baseRadius * (1.8 + 0.6 * t), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (houseImmune && !highlighted) {
    ctx.save();
    ctx.strokeStyle = COLORS.PILL_LIFE;
    ctx.lineWidth = 1.75;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(heroX, heroY, baseRadius * 1.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (hero.dir && glowFactor > 0 && !reducedMotion) {
    // Directional trail behind Pulse
    for (let i = 2; i >= 1; i -= 1) {
      ctx.fillStyle = hexToRgba(heroColor, Math.min(0.45, (0.18 * glowFactor) / i));
      ctx.beginPath();
      ctx.arc(
        heroX - hero.dir.dx * cell * 0.28 * i,
        heroY - hero.dir.dy * cell * 0.28 * i,
        radius * (1 - i * 0.22),
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  const facing = hero.facingDir ?? { dx: 1, dy: 0 };
  const angle = Math.atan2(facing.dy, facing.dx);
  const mouthHalfAngle =
    hero.isMoving && !reducedMotion
      ? 0.04 + 0.58 * (0.5 + 0.5 * Math.sin(elapsedSec * 18))
      : 0.28;

  ctx.save();
  if (glowFactor > 1) {
    ctx.shadowColor = heroColor;
    ctx.shadowBlur = 8;
  }
  ctx.fillStyle = heroColor;
  ctx.beginPath();
  ctx.moveTo(heroX, heroY);
  ctx.arc(heroX, heroY, radius, angle + mouthHalfAngle, angle + Math.PI * 2 - mouthHalfAngle);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawGhostShape(ctx, gx, gy, radius, ghostColor, style = 'classic') {
  if (style === 'scalloped') {
    const topY = gy - radius * 0.08;
    const bottomY = gy + radius * 0.92;
    const leftX = gx - radius;
    const rightX = gx + radius;
    const waveWidth = (radius * 2) / 3;
    ctx.fillStyle = ghostColor;
    ctx.beginPath();
    ctx.arc(gx, topY, radius, Math.PI, 0, false);
    ctx.lineTo(rightX, bottomY);
    for (let i = 0; i < 3; i += 1) {
      const xStart = rightX - i * waveWidth;
      const xMid = xStart - waveWidth * 0.5;
      const xEnd = xStart - waveWidth;
      ctx.quadraticCurveTo(xMid, bottomY - radius * 0.34, xEnd, bottomY);
    }
    ctx.lineTo(leftX, topY);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (style === 'neon-ring') {
    ctx.fillStyle = hexToRgba(ghostColor, 0.2);
    ctx.strokeStyle = ghostColor;
    ctx.lineWidth = Math.max(1.75, radius * 0.24);
    ctx.beginPath();
    ctx.arc(gx, gy, radius * 0.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    return;
  }

  ctx.fillStyle = ghostColor;
  ctx.beginPath();
  ctx.arc(gx, gy, radius, 0, Math.PI * 2);
  ctx.fill();
}

function renderGhosts(
  ctx,
  ghosts,
  cell,
  overdriveMs,
  slowdownMs,
  elapsedSec,
  theme,
  fontFamily,
  ghostPalette,
  reducedMotion,
  ghostStyle = 'classic'
) {
  const isWarning = overdriveMs > 0 && overdriveMs <= TIMINGS.POWER_PILL_WARNING_MS;
  const flickerAlt = !reducedMotion && isWarning && Math.floor(elapsedSec * 12) % 2 === 1;
  const vulnerableColor = ghostPalette?.vulnerable ?? COLORS.GHOST_VULNERABLE;

  for (const ghost of ghosts) {
    const gx = (ghost.x + 0.5) * cell;
    const gy = (ghost.y + 0.5) * cell;
    const radius = Math.max(4, cell * 0.34);
    const ghostColor = ghostPalette?.[ghost.id] ?? ghost.color;

    if (ghost.mode === 'returning') {
      ctx.strokeStyle = theme.isLight ? 'rgba(15, 23, 42, 0.35)' : 'rgba(226, 232, 240, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(gx, gy, radius * 0.9, 0, Math.PI * 2);
      ctx.stroke();

      const eyeOffsetX = ghost.dir ? ghost.dir.dx * radius * 0.25 : 0;
      const eyeOffsetY = ghost.dir ? ghost.dir.dy * radius * 0.25 : 0;
      const eyeSpread = radius * 0.32;
      const eyeRadius = Math.max(1.8, radius * 0.18);

      ctx.fillStyle = theme.text;
      ctx.beginPath();
      ctx.arc(gx - eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
      ctx.arc(gx + eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    ctx.save();
    if (ghost.mode === 'cooldown') {
      ctx.globalAlpha = 0.6;
    }

    if (ghost.vulnerable) {
      const jitterX = isWarning && !reducedMotion ? Math.sin(elapsedSec * 45 + ghost.y) * cell * 0.04 : 0;
      const strokeColor = flickerAlt ? theme.text : vulnerableColor;
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = flickerAlt ? 'rgba(226, 232, 240, 0.25)' : hexToRgba(vulnerableColor, 0.22);
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(gx + jitterX, gy, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      // Wavy scared mouth for non-color vulnerability cue
      const mouthY = gy + radius * 0.34;
      const mouthW = radius * 0.48;
      const waveH = Math.max(1.5, radius * 0.14);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(gx + jitterX - mouthW, mouthY);
      ctx.lineTo(gx + jitterX - mouthW * 0.5, mouthY - waveH);
      ctx.lineTo(gx + jitterX, mouthY + waveH);
      ctx.lineTo(gx + jitterX + mouthW * 0.5, mouthY - waveH);
      ctx.lineTo(gx + jitterX + mouthW, mouthY);
      ctx.stroke();
    } else {
      drawGhostShape(ctx, gx, gy, radius, ghostColor, ghostStyle);
    }

    const eyeOffsetX = ghost.dir ? ghost.dir.dx * radius * 0.25 : 0;
    const eyeOffsetY = ghost.dir ? ghost.dir.dy * radius * 0.25 : 0;
    const eyeSpread = radius * 0.32;
    const eyeRadius = Math.max(1.5, radius * 0.16);

    ctx.fillStyle = ghost.vulnerable
      ? (flickerAlt ? theme.text : vulnerableColor)
      : (ghostStyle === 'neon-ring' ? ghostColor : theme.bg);
    ctx.beginPath();
    ctx.arc(gx - eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.arc(gx + eyeSpread + eyeOffsetX, gy - radius * 0.1 + eyeOffsetY, eyeRadius, 0, Math.PI * 2);
    ctx.fill();

    if (slowdownMs > 0 && ghost.mode === 'active' && !ghost.vulnerable) {
      const floatY = reducedMotion ? 0 : Math.sin(elapsedSec * 5 + ghost.x) * 1.5;
      ctx.fillStyle = ghostPalette?.pillSlowdown ?? COLORS.PILL_SLOWDOWN;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.font = `700 ${Math.max(8, Math.round(cell * 0.32))}px ${fontFamily}`;
      ctx.fillText('z', gx + radius * 0.85, gy - radius * 0.65 + floatY);
    }
    ctx.restore();
  }
}

function renderOverlay(ctx, width, height, title, color, subtitle, theme, fontFamily) {
  const minDim = Math.min(width, height);
  ctx.fillStyle = theme.overlayBg;
  ctx.fillRect(0, 0, width, height);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.max(18, Math.round(minDim * 0.055))}px ${fontFamily}`;
  ctx.fillText(title, width / 2, subtitle ? height / 2 - minDim * 0.04 : height / 2);

  if (subtitle) {
    ctx.fillStyle = theme.text;
    ctx.font = `600 ${Math.max(11, Math.round(minDim * 0.024))}px ${fontFamily}`;
    ctx.fillText(subtitle, width / 2, height / 2 + minDim * 0.045);
  }
}

export function createRenderer(ctx) {
  let staticCanvas = null;
  let staticCtx = null;
  let cacheKey = '';
  let cachedMaze = null;

  function ensureStaticLayer(state, width, height, cell, theme, glowFactor) {
    const canvasW = ctx.canvas?.width || width;
    const canvasH = ctx.canvas?.height || height;
    const nextKey = [
      width,
      height,
      canvasW,
      canvasH,
      state.maze.level,
      state.maze.cols,
      state.maze.rows,
      theme.bg,
      theme.gridLine,
      theme.wallColorMode,
      theme.wallStroke || '',
      glowFactor,
    ].join('|');

    if (staticCanvas && cachedMaze === state.maze && cacheKey === nextKey) {
      return staticCanvas;
    }

    if (!staticCanvas && typeof document !== 'undefined') {
      staticCanvas = document.createElement('canvas');
      staticCtx = staticCanvas.getContext('2d');
    }
    if (!staticCanvas || !staticCtx) return null;

    if (staticCanvas.width !== canvasW || staticCanvas.height !== canvasH) {
      staticCanvas.width = canvasW;
      staticCanvas.height = canvasH;
    }

    const dpr = width > 0 ? canvasW / width : 1;
    staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    staticCtx.fillStyle = theme.bg;
    staticCtx.fillRect(0, 0, width, height);
    renderGrid(staticCtx, width, height, cell, state.maze.cols, state.maze.rows, theme);
    renderMaze(staticCtx, state.maze, cell, theme, glowFactor);

    cachedMaze = state.maze;
    cacheKey = nextKey;
    return staticCanvas;
  }

  function render(state) {
    if (!ctx) return;
    const width = state.boardWidth ?? state.boardPx;
    const height = state.boardHeight ?? state.boardPx;
    const cell = Math.min(width / state.maze.cols, height / state.maze.rows);
    const theme = state.theme;
    const fontFamily = state.fontFamily || 'ui-monospace, monospace';
    const glowFactor = getGlowFactor(state.glowIntensity);
    const reducedMotion = Boolean(state.reducedMotion);

    const cachedLayer = ensureStaticLayer(state, width, height, cell, theme, glowFactor);
    if (cachedLayer) {
      ctx.drawImage(cachedLayer, 0, 0, width, height);
    } else {
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, width, height);
      renderGrid(ctx, width, height, cell, state.maze.cols, state.maze.rows, theme);
      renderMaze(ctx, state.maze, cell, theme, glowFactor);
    }
    renderWarpPortals(ctx, state.maze, cell, state.elapsedSec, reducedMotion);
    renderPills(
      ctx,
      state.maze,
      cell,
      state.elapsedSec,
      state.specialPills,
      theme,
      fontFamily,
      glowFactor,
      reducedMotion,
      state.ghostPalette,
      state.pillVisibility === 'enhanced'
    );

    if (!state.paused) {
      renderHero(
        ctx,
        state.hero,
        cell,
        state.elapsedSec,
        state.heroResumeAnimMs,
        false,
        Boolean(state.heroHouseImmune),
        theme,
        glowFactor,
        reducedMotion
      );
      renderGhosts(
        ctx,
        state.ghosts,
        cell,
        state.overdriveMs,
        state.slowdownMs,
        state.elapsedSec,
        theme,
        fontFamily,
        state.ghostPalette,
        reducedMotion,
        state.ghostStyle
      );
    }

    if (state.gameOver) {
      renderOverlay(
        ctx,
        width,
        height,
        'GAME OVER',
        COLORS.GHOST_CIPHER,
        'PRESS ENTER / SPACE OR TAP TO RESTART',
        theme,
        fontFamily
      );
    } else if (state.levelClearMs > 0) {
      const subtitle = state.levelClearBonusLife
        ? `+1 BONUS LIFE — LEVEL ${state.level + 1} INCOMING...`
        : `LEVEL ${state.level + 1} INCOMING...`;
      renderOverlay(ctx, width, height, 'LEVEL CLEAR', COLORS.PILL_BONUS, subtitle, theme, fontFamily);
    } else if (state.paused) {
      if (state.awaitingLevelStart) {
        renderOverlay(
          ctx,
          width,
          height,
          `LEVEL ${state.level} READY`,
          theme.accent,
          'PRESS SPACE, TAP, OR MOVE TO START',
          theme,
          fontFamily
        );
      } else {
        renderOverlay(
          ctx,
          width,
          height,
          'PAUSED',
          theme.accent,
          'PRESS P, ENTER, ESC, OR CLICK TO RESUME',
          theme,
          fontFamily
        );
      }
      renderHero(ctx, state.hero, cell, state.elapsedSec, 0, true, false, theme, glowFactor, reducedMotion);
    }
  }

  return { render };
}
