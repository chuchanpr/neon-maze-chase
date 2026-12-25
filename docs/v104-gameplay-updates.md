# Neon Maze Chase — Gameplay & Preferences Updates (`v1.0.4`)

Architecture and implementation notes for the five `v1.0.4` updates.

## 1. Staggered Ghost Release (`Red > Orange > Green > Purple`)

- **Configuration (`src/config.js`):** `TIMINGS.GHOST_RELEASE_INTERVAL_MS = 3000`.
- **Release Order (`src/entities/ghost.js`):** Each sentinel in `SENTINEL_DEFS` carries a `releaseIndex`:
  - `cipher` (Red, index `0` in `SENTINEL_DEFS`) has `releaseIndex: 0` (`0 ms`, starts `'active'` immediately).
  - `glitch` (Orange) has `releaseIndex: 1` (`3000 ms`).
  - `proxy` (Green) has `releaseIndex: 2` (`6000 ms`).
  - `vector` (Purple) has `releaseIndex: 3` (`9000 ms`).
- Keeping `cipher` at `state.ghosts[0]` preserves `Glitch`'s flanker targeting without extra lookups.
- While in `'waiting'` mode, ghosts remain stationary at their hub spawn, ignore Overdrive vulnerability, and do not collide with the hero.

## 2. Consumed Ghost Return (`0.5×` Speed) & `3s` Cool-Off

- **Configuration (`src/config.js`):** `SPEEDS.GHOST_RETURN_MULTIPLIER = 0.5` and `TIMINGS.GHOST_COOLDOWN_MS = 3000`.
- **Lifecycle (`src/entities/ghost.js`, `src/main.js`):**
  - Eating a vulnerable ghost calls `ghost.sendHome()`, transitioning it to `'returning'` with `vulnerable = false`.
  - At each tile center while `'returning'`, `findShortestReturnDir()` runs a BFS over walkable maze tiles (including warp tunnels) to step toward the ghost's hub spawn at `0.5×` normal level ghost speed.
  - Upon reaching its hub spawn tile, the ghost snaps to tile center, clears `dir`, and enters `'cooldown'` for `3000 ms` before returning to `'active'` chase.
  - `'returning'` and `'cooldown'` ghosts are non-colliding and cannot be re-eaten or turn vulnerable.
- **Rendering (`src/renderer.js`):** `'returning'` ghosts render as a translucent ring with floating eyes; `'cooldown'` ghosts render at reduced opacity inside the hub.

## 3. Hero Wedge Mouth & Eating Animation

- **State (`src/entities/hero.js`):** Hero tracks `facingDir` (defaulting to `RIGHT`, updated whenever `dir` changes and preserved when stopped) and `isMoving`.
- **Rendering (`src/renderer.js`):** `renderHero()` draws a single circular arc with a directional wedge mouth oriented along `facingDir`. When moving, the mouth half-angle oscillates smoothly (`0.04–0.62 rad`) via `Math.sin(elapsedSec * 18)`; when idle, it holds slightly open (`0.28 rad`).

## 4. Custom Grid Size in Preferences

- **Configuration (`src/config.js`):** `GRID.MIN_CUSTOM_SIZE = 15`, `GRID.MAX_CUSTOM_SIZE = 35`.
- **Normalization (`src/maze.js`):** `normalizeOddSize(value, fallback)` clamps to `[15, 35]` and rounds even integers up to the next odd integer (capped at `35`).
- **UI & Wiring (`index.html`, `styles/main.css`, `src/main.js`):** `#pref-grid-size` includes `Custom...`, revealing `#pref-grid-custom` (`type="number"`, `min="15"`, `max="35"`, `step="2"`). Opening Preferences syncs the preset or custom input with `prefs.gridSize`, and `applyPrefs()` normalizes custom input before restarting.

## 5. Default Starting Lives

- `SCORING.INITIAL_LIVES` in `src/config.js`, `#hud-lives`, and `#pref-starting-lives` in `index.html` now default to `2`.
