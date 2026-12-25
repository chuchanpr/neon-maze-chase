# Phase 5 Renderer & Loop — Canvas Renderer Extraction, Level Progression & Restart Flow

## Overview

Phase 5 extracts all HTML5 Canvas 2D drawing into `src/renderer.js` and completes the core game state machine in `src/main.js` with `LEVEL CLEAR` transitions and `GAME OVER` restarts.

## `src/renderer.js` Module Split

`createRenderer(ctx)` encapsulates all 2D canvas rendering and exposes `render(state)`:

- **Cyber-Maze Grid & Walls**: `renderGrid()` draws `1px` `COLORS.GRID_LINE` guides aligned to half-pixel coordinates; `renderMaze()` renders `TILE.WALL` blocks with `COLORS.WALL_GLOW` fills and `COLORS.WALL_STROKE` outlines, plus violet-accented `TILE.HUB` cells for the central Ghost Gang hub.
- **3 Distinct Pill Visuals**: `renderPills()` draws `PILL.STANDARD` as crisp circular dots, `PILL.POWER` as pulsing cyan orbs with an outer ring, and `PILL.BONUS` as pulsing golden diamonds with a bright highlight stroke.
- **Hero & Ghost Gang**: `renderHero()` draws Pulse with a 2-step fading cyan directional trail and leading direction dot; `renderGhosts()` draws role-colored sentinels with directional eyes, switching to hollow `COLORS.GHOST_VULNERABLE` cyan with `TIMINGS.POWER_PILL_WARNING_MS` flicker and horizontal glitch jitter during the final 2 seconds of Overdrive.
- **Canvas Overlays**: `renderOverlay()` renders translucent dark backdrops with centered title and subtitle prompts for `GAME OVER`, `LEVEL CLEAR`, and `PAUSED`.

## Level-Clear Transition Flow

1. After `state.hero.update()` in `src/main.js`, `update(dt)` checks `state.maze.getRemainingStandardPills() === 0`.
2. When all Standard Pills are collected, `state.levelClearMs` is set to `LEVEL_CLEAR_DURATION_MS` (`1800ms`), Overdrive state (`overdriveMs`, `ghostComboIndex`, and ghost `vulnerable` flags) is cleared, and ghost movement/collisions are skipped for the transition window.
3. While `state.levelClearMs > 0`, `renderer.render(state)` displays the `LEVEL CLEAR` overlay (`LEVEL <n+1> INCOMING...`) and pause toggling is ignored.
4. Once `state.levelClearMs` reaches `0`, `advanceLevel()` increments `state.level`, generates a fresh unique maze via `createMaze(state.level)`, clears any buffered input, and resets hero and Ghost Gang positions.

## Game-Over Restart State Machine

- When `state.lives` reaches `0`, `state.gameOver` becomes `true` and `renderer.render(state)` displays `GAME OVER` with `PRESS ENTER / SPACE OR TAP TO RESTART`.
- Pressing `Enter` or `Space` (`onGameOverKeyDown`) or tapping/clicking the canvas (`onCanvasTap`) calls `restartGame()`, which resets `score`, `level` (`1`), `lives` (`SCORING.INITIAL_LIVES`), `paused`, `gameOver`, and `levelClearMs`, generates a new Level 1 maze (`createMaze(1)`), clears input buffers, and resets entity positions while preserving `state.highScore`.
