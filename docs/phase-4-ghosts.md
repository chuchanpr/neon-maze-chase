# Phase 4 Ghost Gang AI — Sentinel Roles, Stochastic Pathing & Vulnerable Mode

## Overview

Phase 4 introduces the 4 Ghost Gang sentinels (`src/entities/ghost.js`) and integrates them into the game loop, canvas renderer, collision/scoring system, and `LIVES` HUD (`src/main.js`).

## Sentinel Roles & Constant Speed

All 4 sentinels move at `SPEEDS.GHOST_TILES_PER_SEC` (`5.6` tiles/sec, constant across all levels), slightly slower than the hero (`6.0` tiles/sec), creating pressure through coordinated positioning rather than speed scaling:

- **Cipher (Hunter — Neon Red `#ff2e63`)**: Targets the hero's current rounded grid tile `(heroX, heroY)`.
- **Vector (Ambusher — Neon Magenta `#e040fb`)**: Targets `4` tiles ahead of the hero's current movement direction (`AMBUSHER_LOOKAHEAD = 4`).
- **Glitch (Flanker — Neon Amber `#ffab00`)**: Computes a pincer flank vector `2 * ahead2 - cipherPos`, mirroring Cipher across a point 2 tiles ahead of the hero.
- **Proxy (Roamer — Neon Lime `#76ff03`)**: Wanders across random maze coordinates and snaps toward the hero when within `6` tiles (`ROAMER_CHASE_RADIUS = 6`).

## Stochastic Intersection Pathing

At every tile center, each ghost queries `maze.getValidDirections(tileX, tileY)` so it can never enter wall tiles:

1. **No-Reversal Rule**: Immediate 180-degree reversals are excluded unless the ghost is at a dead end (`nonReversing.length === 0`).
2. **Epsilon-Greedy Selection**: At intersections (`candidates.length > 1`), with probability `epsilon` (`0.2`–`0.35` by role), the ghost picks a random valid direction. Otherwise, it scores each candidate by Manhattan distance to its target with small random jitter (`±0.175`) so paths are never a fixed deterministic script.
3. **Sub-Step Center Snapping**: Movement between tile centers mirrors the hero's sub-step loop to prevent floating-point drift.

## Vulnerable Mode & Hub Respawn

- **Overdrive Activation**: Collecting a `PILL.POWER` sets `state.overdriveMs` to `TIMINGS.POWER_PILL_DURATION_MS` (`8000ms`), resets `state.ghostComboIndex` to `0`, and switches all 4 ghosts into `vulnerable = true` with an immediate 180-degree direction reversal.
- **Fleeing & Warning Flicker**: Vulnerable ghosts invert their Manhattan scoring to maximize distance from the hero. They render in hollow cyan (`COLORS.GHOST_VULNERABLE`) and flicker with horizontal glitch jitter during the final `TIMINGS.POWER_PILL_WARNING_MS` (`2000ms`).
- **Collisions & Respawn**:
  - **Eating a Vulnerable Ghost**: Awards `SCORING.GHOST_COMBO` (`[200, 400, 800, 1600]`), updates `HIGH SCORE` if exceeded, and calls `ghost.respawn(maze.ghostHub)` to return the sentinel to its hub slot in normal state.
  - **Caught by an Active Ghost**: Decrements `state.lives` (updating `LIVES` in the HUD), resets hero and all ghosts to their spawn/hub positions, and transitions to `GAME OVER` when `lives` reaches `0`.
