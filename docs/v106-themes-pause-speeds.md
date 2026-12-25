# `v1.0.6` — Themes, Pause UX, Level Start Confirmation, Ghost Speeds & Bonus Lives

## Ghost Speeds (`src/config.js`, `src/entities/ghost.js`)
- Each sentinel has an explicit `speedMultiplier` (`cipher: 1.00`, `vector: 0.92`, `glitch: 0.86`, `proxy: 0.80`) applied on top of `(SPEEDS.GHOST_TILES_PER_SEC + levelBonus)`.
- Returning ghosts and vulnerable ghosts both move at `0.5×` their own `baseSpeed` (`GHOST_RETURN_MULTIPLIER` and `GHOST_VULNERABLE_MULTIPLIER`).

## Theme Engine (`src/theme.js`, `src/renderer.js`, `styles/main.css`)
- Theme state is session-scoped in memory to preserve the `nmc_high_score` cookie-only persistence rule.
- Defaults to `System` (`prefers-color-scheme`) with `Classic` pure Black (`#000000`) in Dark mode and pure White (`#ffffff`) in Light mode.
- Curated presets (`classic`, `midnight-paper`, `slate-ivory`) and `custom` background/text color pickers derive `surface`, `border`, `muted`, `accent`, `gridLine`, `pillStandard`, `overlayBg`, and `backdrop` while leaving neon maze walls, hero, ghosts, and special pills unchanged.

## Pause UX & Level Start Confirmation (`src/main.js`, `src/renderer.js`, `src/input.js`)
- While paused (including `awaitingLevelStart`), ghosts are hidden so the maze is uncluttered, and the hero is rendered above the overlay with a pulsing neon highlight ring.
- Resuming starts gameplay immediately and runs a `2000ms` (`TIMINGS.HERO_RESUME_ANIM_MS`) hero scale-down (`1.65×` → `1.0×`) and fading ring animation.
- Levels start paused by default (`prefs.pauseAtLevelStart = true`, configurable in Prefs) and resume on `Space`, `P`, `Enter`, canvas tap, or any directional key/swipe.

## Even-Level Bonus Life (`src/main.js`, `src/renderer.js`)
- Clearing an even level starting at Level 2 (`2, 4, 6, ...`) awards `+1` life (capped at `SCORING.MAX_LIVES`) and displays `+1 BONUS LIFE` on the `LEVEL CLEAR` overlay.
