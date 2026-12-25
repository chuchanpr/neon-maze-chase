# Neon Maze Chase — v1.0.2 Gameplay & Preferences Architecture

This document records the design rationale for `v1.0.2` (`plan/plan_v102.md`).

## 1. Warp Tunnels
- `computeMazeLayout(cols, rows)` selects one odd column `warpX` and one odd row `warpY` near the maze center so both edge openings `(warpX, 0)` ↔ `(warpX, rows - 1)` and `(0, warpY)` ↔ `(cols - 1, warpY)` connect directly to odd-aligned spanning-tree corridors.
- `maze.getStepTarget(tileX, tileY, dir)` abstracts single-tile stepping and edge wrapping for both `hero.js` and `ghost.js`.
- `ghost.js` uses `wrappedManhattan` distance so ghosts evaluate shortest paths through warp tunnels rather than treating edge walls as dead ends.

## 2. Timed Special Pills (Star & `+1` Life)
- `PILL.STAR` (300 pts) and `PILL.LIFE` (+1 life, capped at `SCORING.MAX_LIVES = 9`) do not count toward `remainingStandardPills`.
- Both are spawned by `maze.placeSpecialPill(type)` on random unoccupied interior `TILE.CORRIDOR` tiles and cleared on expiration via `maze.clearPillAt(x, y, type)`.
- `Star Pill` respawns after a random cooldown (`12–22s`), while `+1 Life Pill` spawns at most once per level (`6–18s` delay). Both remain active for `10s` with a `2s` flicker warning.

## 3. Level Scaling & Dynamic Grid Geometry
- `createMaze(level, seed, { cols, rows })` computes `hubBounds`, `hubExits`, and `heroSpawn` dynamically for any odd square grid `>= 15` (`15×15`, `21×21`, `25×25`).
- Across levels: `braidMaze` increases `extraLoopRate`, `ghost.js` increases ghost speed up to `+1.2` tiles/sec, `main.js` shortens Overdrive duration down to a `4500ms` floor, and `renderer.js` cycles `COLORS.LEVEL_THEMES`.

## 4. Preferences Modal & Persistence Boundary
- `Grid Size` and `Starting Lives` are strictly session-only in-memory preferences in `src/main.js`.
- Consistent with `AGENTS.md`, `nmc_high_score` remains the only browser cookie; the Preferences modal provides a direct `Clear High Score` button wired to `clearHighScore()` in `src/storage.js`.
