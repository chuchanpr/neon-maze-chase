# Phase 3 Hero & Input — Turn Buffering, Grid Snapping & Pill Collection

## Overview

Phase 3 adds player control (`src/input.js`), smooth grid-based hero movement (`src/entities/hero.js`), and live game-loop/HUD integration (`src/main.js`).

## Input Handling (`src/input.js`)

- **Desktop Keyboard**: Maps `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight` and `W`/`A`/`S`/`D` (case-insensitive) to canonical direction objects from `DIRECTIONS` in `src/maze.js`.
- **Pause Toggle**: `P` and `Space` invoke `onTogglePause` (ignoring `event.repeat` so holding a key does not rapidly toggle pause).
- **Browser Shortcut Safety**: Events with `ctrlKey`, `metaKey`, or `altKey` are ignored so browser shortcuts remain intact. Arrow keys and `Space` call `preventDefault()` to prevent page scrolling.
- **Touch Swipe Gestures**: Tracks a single active touch on `#game-canvas`. Once displacement exceeds `24px`, the dominant axis sets the buffered direction and re-anchors the touch origin so players can chain corner turns in one continuous swipe.

## Grid-Snapped Movement & Turn Buffering (`src/entities/hero.js`)

- **Tile-Coordinate Space**: Hero position `(x, y)` uses tile units where integer coordinates represent exact tile centers. `SPEEDS.HERO_TILES_PER_SEC` (`6.0`) controls movement speed, and `dt` is clamped by `TIMINGS.MAX_DT_SEC` (`0.05s`).
- **Sub-Step Center Snapping**: `update()` advances remaining distance in a loop bounded by the next tile center:
  - **At Tile Center**: Snaps `(x, y)` to integers, checks `maze.getValidDirections(tileX, tileY)`, applies `bufferedDir` if valid (consuming the buffer), and stops cleanly (`dir = null`) if the current direction is blocked by a wall.
  - **Between Tile Centers**: Allows immediate 180-degree reversal along the corridor and snaps cleanly when reaching the next tile center so floating-point drift never accumulates.
- **Wall Safety**: Because every forward step from a tile center is gated by `maze.getValidDirections(tileX, tileY)`, the hero can never enter `TILE.WALL` tiles.

## Pill Collection & Overdrive (`src/main.js`)

- **Scoring**: When the hero reaches a tile center, `maze.consumePill(tileX, tileY)` awards `+10` (`PILL.STANDARD`), `+50` (`PILL.POWER`), or `+150` (`PILL.BONUS`) and updates `SCORE` and `HIGH SCORE` in the HUD.
- **Overdrive Timer**: Consuming `PILL.POWER` sets `state.overdriveMs` to `TIMINGS.POWER_PILL_DURATION_MS` (`8000ms`), driving `#overdrive-fill` width and a warning flicker during the final `2000ms`.
- **Pause State**: When `state.paused` is `true`, hero movement and Overdrive countdown freeze and a `PAUSED` overlay renders on the canvas.
