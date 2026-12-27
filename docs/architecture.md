# Neon Maze Chase — Architecture & Engineering Reference

## 1. Overview & Stack

**Neon Maze Chase** is a zero-build Vanilla HTML5 Canvas + ES Modules arcade maze game designed to run identically on a local HTTP server (`python -m http.server 8080`) and on GitHub Pages with no bundler, transpiler, or runtime npm dependencies.

- **Zero-Build Static ES Modules:** Native `<script type="module" src="src/main.js">` loads all modules directly over HTTP/HTTPS.
- **Relative Asset Paths:** `index.html` references `styles/main.css` and `src/main.js` without leading slashes so the app works both at `/` and under project subpaths (e.g., `/neon-maze-chase/`).
- **Strict Content Security Policy (CSP):** `index.html` enforces `default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com;` so Google Sans loads cleanly with a `system-ui` fallback.
- **DOM Security:** No `innerHTML` or dynamic HTML string injection is used; HUD values are updated via `textContent` and `data-*` attributes, and all gameplay visuals are drawn via Canvas 2D.
- **HiDPI & Frame Pacing:** `src/main.js` scales the canvas using `devicePixelRatio` (capped at `2`) for crisp lines on HiDPI displays and clamps `requestAnimationFrame` delta-time to `TIMINGS.MAX_DT_SEC` (`0.05s`) to prevent large simulation jumps across tab switches.

---

## 2. Module Responsibilities

- **`index.html`**: Semantic shell containing the HUD (`SCORE`, `HIGH SCORE` + `NEW RECORD` badge, `LEVEL` + transition badge, `LIVES` + heart icons, SFX toggle & volume slider, Statistics `#btn-stats`, Fullscreen `#btn-fullscreen`, Help `#btn-help`, Restart `#btn-restart`, and Settings `#btn-prefs`), the `.status-strip` (`READY`/`PLAYING`/`PAUSED`/`LEVEL CLEARED`/`GAME OVER` badge, Overdrive bar, and remaining seconds), `<canvas id="game-canvas">` with `#canvas-status` (`aria-describedby`) and `#game-announcer` (`aria-live="polite"`), `#touch-dpad`, and modals (`#prefs-modal`, `#stats-modal`, `#help-modal`, `#tutorial-modal`, `#restart-confirm-modal`).
- **`styles/main.css`**: Responsive layout and theme CSS variables (`surface`, `border`, `muted`, `accent`, `backdrop`), sizing the game container for desktop and mobile viewports without horizontal overflow, plus HUD semantic colors (`--hud-yellow`, `--hud-green`, `--hud-blue`, `--hud-red`, dynamic `data-tone` coloring on `#hud-lives`), project-wide `:focus-visible` outlines, reduced-motion CSS, D-pad positioning/sizing (`data-dpad-pos`, `data-dpad-size`), and modal styles.
- **`src/config.js`**: Frozen configuration constants (`GRID`, `SPEEDS`, `TIMINGS`, `SCORING`, `COLORS`, `STORAGE`, `AUDIO`, `FONT_PRESETS`, `COLOR_PALETTES`/`GHOST_PALETTES`, `GHOST_STYLES`, `ACCESSIBILITY_PRESETS`, `DPAD_POSITIONS`, `DPAD_SIZES`, `GLOW_LEVELS`, `UI_SCALES`, `STARTING_LEVELS`, `DIFFICULTY_PRESETS`, `SWIPE_SENSITIVITY_PX`, `DEFAULT_KEYBINDS`, `GAMEPAD_BUTTON_LABELS`) shared across all modules.
- **`src/main.js`**: Central state machine, game loop, HUD synchronization, Overdrive/special-pill timers, collision handling, level transitions (`LEVEL CLEAR` / `GAME OVER`), persisted `prefs` & `theme` management (with Draft/Preview/Commit, Export/Import, and Accessibility/Difficulty preset detection), lifetime & session statistics tracking, modal focus/`inert`/restore management, `visibilitychange`/`pagehide` auto-pause, and `init()`/`cleanup()` lifecycle.
- **`src/maze.js`**: Procedural odd-lattice braided maze generator (`createMaze`), warp tunnel layout, connectivity verification, pill placement, and tile/step boundary API.
- **`src/input.js`**: Remappable keyboard bindings (with `WASD`/`Space` fallbacks and `shouldYieldKeyToFocusedControl()`), single-touch swipe gesture handling (`SWIPE_SENSITIVITY_PX`), on-screen D-pad `triggerDirection()`, and Gamepad polling, reconnection (`gamepadconnected`/`gamepaddisconnected`), and `rumble()`.
- **`src/entities/hero.js`**: Grid-snapped hero movement, turn buffering, and facing/mouth-animation state.
- **`src/entities/ghost.js`**: Four-sentinel Ghost Gang AI, staggered hub release, stochastic intersection pathing, vulnerable mode, and BFS hub return.
- **`src/renderer.js`**: HTML5 Canvas 2D drawing with offscreen static maze/grid layer caching (`ensureStaticLayer`), warp portals, pills (with `enhanced` pill visibility), hero, ghosts (`drawGhostShape()` supporting `classic`, `scalloped`, and `neon-ring`), reduced-motion consistency, and overlays (`PAUSED`, `LEVEL CLEAR`, `GAME OVER`).
- **`src/audio.js`**: Zero-asset Web Audio API synthesizer with separate `sfxGain` and `musicGain` buses, procedural background music loop, and `unlock()`/`suspend()`/`resume()`/`destroy()` plus `statechange` and closed-context recovery.
- **`src/theme.js`**: Persisted theme engine supporting System (`prefers-color-scheme`), curated Light/Dark presets (`classic`, `midnight-paper`, `slate-ivory`), custom background/text/accent/wall colors, `resolveWallTheme()`, `hexToRgba()`, and 6-category WCAG 2.1 contrast ratio / text-color suggestion helpers.
- **`src/theme-preview.js`**: Miniature maze Canvas 2D renderer for the live theme preview panel inside `#prefs-modal`, sharing `resolveWallTheme()` and `drawGhostShape()`.
- **`src/sr-feedback.js`**: Screen-reader feedback engine (`buildCanvasStatusText()`, `formatDirectionsList()`, `analyzeThreat()`, `createScreenReaderFeedback()`) powering `#canvas-status` and throttled intersection, blocked-turn, threat, and vulnerability cues for `#game-announcer`.
- **`src/storage.js`**: Browser cookie persistence (`nmc_high_score`) with dynamic path scoping and strict integer validation, plus `localStorage` persistence for settings (`nmc_settings`, schema v2 with `migrateSettingsPayload()`), first-visit tutorial (`nmc_tutorial_seen`), and gameplay statistics (`nmc_stats`).

---

## 3. Maze & Pill Engine (`src/maze.js`)

### Odd-Lattice Carving & Dynamic Grid Geometry

- `createMaze(level, seed, options)` supports any odd square grid `>= 15` (presets `15×15`, `21×21`, `25×25`, and custom odd sizes `15`–`35` via `normalizeOddSize(value, fallback)`). Odd dimensions ensure symmetric outer walls, odd-aligned corridors, and a centered Ghost Gang hub.
- Corridors are carved on odd coordinates using a randomized recursive backtracker seeded with a `mulberry32` PRNG so every run and level generates a unique maze.
- `computeMazeLayout(cols, rows)` dynamically computes `hubBounds`, `hubExits` (four cardinal exits connecting directly to odd-lattice corridor cells), `heroSpawn`, and warp tunnel coordinates (`warpX`, `warpY`).

### Warp Tunnels & Braided Connectivity

- **Warp Tunnels:** Edge openings `(warpX, 0)` ↔ `(warpX, rows - 1)` and `(0, warpY)` ↔ `(cols - 1, warpY)` wrap seamlessly across opposite edges. `maze.getStepTarget(tileX, tileY, dir)` abstracts single-tile stepping and edge wrapping for both `hero.js` and `ghost.js`.
- **Braided Loops:** After spanning-tree carving, `braidMaze()` inspects every odd-lattice non-hub cell. Dead ends (walkable neighbor count `<= 1`) carve a bridge through an adjacent wall to another odd cell, and non-dead-end cells carve extra loops at a level-scaled `extraLoopRate` to create multiple flanking routes.
- **BFS Verification:** `isFullyConnected()` runs a Breadth-First Search from `heroSpawn` across all non-wall tiles to guarantee 100% of walkable tiles (including the Ghost Gang hub and all four exits) are reachable.
- **Boundary API:** `isWalkable(tileX, tileY)` and `getValidDirections(tileX, tileY)` enforce wall boundaries so entities can never enter `TILE.WALL` tiles.

### Pill Placement & Level Scaling

- **Standard Pills (`+10 pts`, `PILL.STANDARD`):** Placed on all remaining `TILE.CORRIDOR` tiles (excluding `heroSpawn`, `TILE.HUB`, Power, and Bonus tiles). Clearing all Standard Pills triggers `LEVEL CLEAR`.
- **Power / Immunity Pills (`+50 pts`, `PILL.POWER`):**
  - Base count is `4` for Classic `21` rows, scaling up by `+1` for every `25%` increase in vertical `rows` above `21` (`floor((rows - 21) / (21 * 0.25))`, e.g. `+1` at `>= 27` rows, `+2` at `>= 32` rows).
  - Default (`randomizePowerPills: false`): Placed at the 4 outer corners `(1, 1)`, `(cols - 2, 1)`, `(1, rows - 2)`, and `(cols - 2, rows - 2)`, with any extra vertical-scaling pills distributed evenly along the left/right outer corridors.
  - Randomized (`randomizePowerPills: true`, toggled via `RANDOMIZE IMMUNITY PILLS` in Settings): Places 1 `PILL.POWER` per quadrant (split by `hubBounds.centerX` and `hubBounds.centerY`) on a randomly chosen `TILE.CORRIDOR` tile (excluding `heroSpawn` and `TILE.HUB`), with a fallback to remaining eligible `TILE.CORRIDOR` tiles up to the target count.
- **Bonus Pills (`+150 pts`, `PILL.BONUS`):** 2–3 pills placed on high-degree central corridor junctions near the hub.
- **Timed Special Pills (`PILL.STAR`, `PILL.LIFE`, `PILL.SLOWDOWN`):**
  - `PILL.STAR` (`+300 pts`) respawns on a random unoccupied interior corridor tile after a `12–22s` cooldown.
  - `PILL.LIFE` (`+1` life, capped at `SCORING.MAX_LIVES = 9`) spawns at most once per level after a `6–18s` delay.
  - `PILL.SLOWDOWN` (`+100 pts`) respawns on a random unoccupied interior corridor tile after a `14–24s` cooldown and slows active non-vulnerable ghosts to `0.5×` speed for `8s` (`TIMINGS.SLOWDOWN_DURATION_MS`).
  - All three remain active for `10s` (`TIMINGS.SPECIAL_PILL_DURATION_MS`) with a `2s` flicker warning (`TIMINGS.SPECIAL_PILL_WARNING_MS`) and do not count toward `remainingStandardPills`.
- **Even-Level Bonus Life:** Clearing an even level starting at Level 2 (`2, 4, 6, ...`) awards `+1` life (capped at `SCORING.MAX_LIVES`) and displays `+1 BONUS LIFE` on the `LEVEL CLEAR` overlay.

---

## 4. Hero & Input (`src/input.js`, `src/entities/hero.js`)

### Input Handling (`src/input.js`)

- **Keyboard:** Maps remappable `keybinds` (defaulting to `Arrow` keys, `P` pause, `R` restart, `O` settings, `?` help, `F` fullscreen) plus `WASD` and `Space` fallbacks when unbound. `Enter` resumes from pause or restarts on `GAME OVER`, and `shouldYieldKeyToFocusedControl()` yields native keys (`Enter`/`Space` on buttons, Arrow/Home/End/Page keys on range sliders, typing in inputs/selects) to focused controls.
- **Shortcut Safety:** Events with `ctrlKey`, `metaKey`, or `altKey` are ignored so standard browser shortcuts (`Ctrl+R`/`Cmd+R`, `Ctrl+S`/`Cmd+S`) remain intact; Arrow keys and `Space` call `preventDefault()` to prevent page scrolling.
- **Touch Swipes & On-Screen D-Pad:** Tracks a single active touch on `.game-shell` (excluding HUD, modals, and controls) when `touchMode` is `'swipe'` or `'both'`. Once displacement exceeds `SWIPE_SENSITIVITY_PX` (`36px` low, `24px` normal, `14px` high), the dominant axis sets the buffered direction and re-anchors the touch origin for chained corner turns. When `touchMode` is `'dpad'` or `'both'`, `#touch-dpad` dispatches `triggerDirection()` with `pointerdown`/`click` deduplication in `src/main.js` and configurable `dpadPosition`/`dpadSize`.
- **Gamepad:** `pollGamepad()` reads `navigator.getGamepads()` (wrapped in `try/catch`) for D-pad and left analog stick movement (`0.4` deadzone) plus confirm, pause, and restart buttons, while `gamepadconnected`/`gamepaddisconnected` track `activeGamepadIndex`, reset edge state, and `rumble()` triggers `dual-rumble` vibration when enabled.

### Grid-Snapped Movement & Turn Buffering (`src/entities/hero.js`)

- **Tile-Coordinate Space:** Hero `(x, y)` uses tile units where integers represent exact tile centers. Movement runs at `SPEEDS.HERO_TILES_PER_SEC` (`6.0` tiles/sec).
- **Sub-Step Center Snapping:** `update()` advances remaining distance in a loop bounded by the next tile center:
  - **At Tile Center:** Snaps `(x, y)` to integers, checks `maze.getValidDirections(tileX, tileY)`, applies `bufferedDir` if valid, and stops cleanly (`dir = null`) if blocked by a wall.
  - **Between Tile Centers:** Allows immediate 180-degree reversal along the corridor and snaps cleanly at the next tile center so floating-point drift never accumulates.
- **Facing & Mouth State:** Tracks `facingDir` (defaulting to `RIGHT`, preserved when stopped) and `isMoving` for the renderer's wedge mouth animation.

---

## 5. Ghost Gang AI (`src/entities/ghost.js`)

### Sentinel Roles, Speeds & Staggered Release

All 4 sentinels share a base speed of `SPEEDS.GHOST_TILES_PER_SEC` (`5.6` tiles/sec) plus a per-level bonus (`+0.15` per level up to `+1.2`), scaled by each sentinel's explicit `speedMultiplier`:

| Sentinel | Color | Role | `speedMultiplier` | Release Order (`3000ms` interval) |
| :--- | :--- | :--- | :--- | :--- |
| **Cipher** | Neon Red (`#ff2e63`) | Hunter — targets hero's rounded tile | `1.00` | `0` (`0 ms`, immediate) |
| **Glitch** | Neon Amber (`#ffab00`) | Flanker — mirrors Cipher across 2 tiles ahead of hero | `0.86` | `1` (`3000 ms`) |
| **Proxy** | Neon Lime (`#76ff03`) | Roamer — wanders randomly, chases within `6` tiles | `0.80` | `2` (`6000 ms`) |
| **Vector** | Neon Magenta (`#e040fb`) | Ambusher — targets `4` tiles ahead of hero | `0.92` | `3` (`9000 ms`) |

- Keeping `Cipher` at `state.ghosts[0]` preserves `Glitch`'s flanker vector lookup without extra indirection.
- While in `'waiting'` mode inside the hub, ghosts remain stationary and do not collide with the hero.

### Stochastic Intersection Pathing

At every tile center, each active ghost queries `maze.getValidDirections(tileX, tileY)`:

1. **No-Reversal Rule:** Immediate 180-degree reversals are excluded unless at a dead end (`nonReversing.length === 0`).
2. **Epsilon-Greedy Selection:** At intersections (`candidates.length > 1`), with probability `epsilon` (`0.2`–`0.35` by role), the ghost picks a random valid direction. Otherwise, it scores candidates using `wrappedManhattan` distance (evaluating shortest paths through warp tunnels) plus small jitter (`±0.175`) so paths never collapse into a deterministic script.

### Overdrive, Timer Stacking, House Vulnerability & Return Lifecycle

- **Overdrive & Timer Stacking:** Consuming `PILL.POWER` adds `durationMs = getOverdriveDurationMs(state.level)` (`8000ms` minus `350ms` per level down to a `4500ms` floor) to `state.overdriveMs` (`state.overdriveMs += durationMs` when already active, or `= durationMs` from `0`). `state.overdriveMaxMs` is synced to `state.overdriveMs` so the HUD bar drains from `100%` over the full stacked duration. `state.ghostComboIndex` is preserved while Overdrive is already active and reset to `0` only when starting from `0` (or on expiration, level clear, or position reset).
- **Vulnerable Mode:** Active ghosts move at `0.5×` their `baseSpeed` (`SPEEDS.GHOST_VULNERABLE_MULTIPLIER`), invert Manhattan scoring to flee, and flicker during the final `2000ms` (`TIMINGS.POWER_PILL_WARNING_MS`).
- **House Vulnerability:** When `prefs.immunityPillAffectsHouse` is `true` (default), `waiting` and `cooldown` ghosts inside the hub also become `vulnerable` while staying stationary. Eating a vulnerable house ghost awards the next combo score (`SCORING.GHOST_COMBO`: `[200, 400, 800, 1600]`) and calls `ghost.resetHouseCooldown()` in place.
- **Consumed Return & Cooldown:** Eating an active vulnerable ghost calls `ghost.sendHome()`, switching it to `'returning'` (`vulnerable = false`) at `0.5×` speed (`SPEEDS.GHOST_RETURN_MULTIPLIER`). At each tile center, `findShortestReturnDir()` runs a BFS over walkable tiles (including warp tunnels) back to its hub spawn, then enters `'cooldown'` for `TIMINGS.GHOST_COOLDOWN_MS` (`3000ms`) before resuming `'active'` chase. `'returning'` and `'cooldown'` ghosts are non-colliding and cannot be re-eaten.
- **Hero Caught:** Colliding with an active non-vulnerable ghost decrements `state.lives` (starting at `SCORING.INITIAL_LIVES = 2`), resets entity positions, and transitions to `GAME OVER` when `lives` reaches `0`.

---

## 6. Renderer, Audio & Themes (`src/renderer.js`, `src/audio.js`, `src/theme.js`)

### Canvas Renderer, Scaling & Caching (`src/renderer.js`, `src/main.js`)

- **Canvas Scaling & Resize:** `syncCanvasSize()` measures the `.stage` container, computes square tile dimensions for `cols × rows` (supporting mobile rectangular auto-fit), caps `devicePixelRatio` at `2`, and updates `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)` on `ResizeObserver`, `resize`, `orientationchange`, and `fullscreenchange`.
- **Offscreen Static Cache:** `ensureStaticLayer()` caches the background, `1px` half-pixel-aligned grid lines, `TILE.WALL` blocks (via `resolveWallTheme()`), and violet-accented `TILE.HUB` cells to an offscreen canvas invalidated only when dimensions, `maze`, `theme`, `wallColorMode`/`wallStroke`, or `glowIntensity` change.
- **Pills & Portals:** Renders warp portal markers, `PILL.STANDARD` (dots), `PILL.POWER` (pulsing cyan/accent orbs), `PILL.BONUS` (diamonds), and timed `PILL.STAR` / `PILL.LIFE` / `PILL.SLOWDOWN` pills with `2s` expiration flicker (disabled when `reducedMotion` is active) and optional `enhanced` visibility scaling/contrast rings.
- **Hero Wedge Mouth & Pause UX:** Renders the hero as a circular arc with a directional wedge mouth (`0.04–0.62 rad` oscillating via `Math.sin(elapsedSec * 18)` while moving; `0.28 rad` idle). While paused (including `awaitingLevelStart` when `prefs.pauseAtLevelStart` is `true`), ghosts are hidden, the hero renders above the overlay with a neon highlight ring, and resuming runs a `2000ms` (`TIMINGS.HERO_RESUME_ANIM_MS`) hero scale-down (`1.65×` → `1.0×`).
- **Ghosts & Overlays:** Renders role-colored sentinels via `drawGhostShape()` (`classic`, `scalloped`, `neon-ring`) with directional eyes, dashed/wavy-mouth vulnerable ghosts, translucent ring + floating eyes for `'returning'` ghosts, reduced-opacity `'cooldown'` ghosts, and centered `PAUSED`, `LEVEL CLEAR`, and `GAME OVER` overlays.

### Web Audio Synthesizer & Lifecycle (`src/audio.js`)

- Lazily initializes `window.AudioContext || window.webkitAudioContext` (in `try/catch`) on first user interaction (`audio.unlock()`), recreating `closed` contexts and listening to `statechange` to resync gain and music state.
- Routes short oscillator envelopes through separate `sfxGain` (`soundEnabled` / `soundVolume`) and `musicGain` (`musicEnabled` / `musicVolume`) buses, differentiating `playStandardPill()` blips, `playSpecialPill()` chimes (guarded by `ctx.state === 'running'`), and an optional procedural `MUSIC_NOTES_HZ` loop during active unpaused gameplay.
- Exposes `suspend()` (called on `visibilitychange`/`pagehide`), `resume()`, and `destroy()` (called during `cleanup()`).
- **HUD Controls & Settings Modal:** The HUD includes a live SFX toggle (`#btn-sound-toggle`), SFX volume slider (`#hud-volume`), Statistics (`#btn-stats`), Fullscreen (`#btn-fullscreen`), Help (`#btn-help`), Restart (`#btn-restart`, with optional `#restart-confirm-modal`), and `SETTINGS` (`#btn-prefs`). The Settings modal (`#prefs-modal`, `min(94vw, 560px)`) organizes controls into four accessible tabs (`APPEARANCE`, `ACCESSIBILITY`, `AUDIO & GAMEPLAY`, `CONTROLS`) with independent `RESET THEME`, `RESET GAMEPLAY`, and `RESET KEYS` actions, `EXPORT` / `IMPORT` JSON backup, and `RESET TO DEFAULT` (without clearing `nmc_high_score` or `nmc_stats`).

### Theme Engine (`src/theme.js`, `src/theme-preview.js`)

- Persisted alongside preferences in `localStorage` (`nmc_settings`) and previewed in isolation via `draftThemeState` and `renderThemePreview()` while `#prefs-modal` is open.
- Defaults to `System` (`prefers-color-scheme`) with `Classic` pure Black (`#000000`) in Dark mode and pure White (`#ffffff`) in Light mode.
- Curated presets (`classic`, `midnight-paper`, `slate-ivory`) and `custom` background/text/accent pickers derive `surface`, `border`, `muted`, `accent`, `buttonText`, `gridLine`, `pillStandard`, `overlayBg`, and `backdrop`. Custom accent updates both UI `--cyan` and in-game Hero / Power Pill colors.
- Supports independent Maze Wall color (`Auto (Per-Level)` cycling or `Custom` color override), unified Color Palette presets (`Classic Neon`, `Pastel`, `High Contrast`, `Colorblind-Safe`) across ghosts, special pills, and HUD semantic colors (`--hud-yellow`, `--hud-green`, `--hud-blue`, `--hud-red`), Glow intensity (`Off`, `Low`, `Medium`, `High`), Animation mode (`System (Auto)` respecting OS `prefers-reduced-motion: reduce)` plus explicit `Full` / `Reduced` overrides), and HUD & UI scale (`Small (90%)`, `Normal (100%)`, `Large (115%)`, `Extra Large (130%)`).
- Vulnerable ghosts render with a dashed outline and wavy scared mouth in addition to color so state is clear without relying on color alone.
- `evaluateThemeContrast()` checks 6 accessibility categories: `Main Text` (>= 4.5:1), `Muted Text` (>= 4.5:1), `Button Text` (>= 4.5:1), `Input Borders` (>= 3.0:1), `HUD Labels` (>= 4.5:1), and `Game Objects` (>= 3.0:1).

---

## 7. Persistence & Privacy Boundary (`src/storage.js`)

- **High Score Cookie (`nmc_high_score`) & `localStorage` (`nmc_settings`, `nmc_tutorial_seen`, `nmc_stats`):** High score is persisted in `document.cookie` (`STORAGE.HIGH_SCORE_COOKIE`). Player preferences (`prefs`) and theme state (`theme`) are persisted in `window.localStorage` under `nmc_settings` (`STORAGE.SETTINGS_KEY`, schema `v2`) via `loadSettings()` / `saveSettings()` with `migrateSettingsPayload()` (supporting legacy `v0` flat and `v1` payloads) and `sanitizePrefs()`. Tutorial state is stored in `nmc_tutorial_seen`, and lifetime gameplay statistics (`gamesPlayed`, `bestLevel`, `ghostsCaught`, `pillsCollected`, `levelsCleared`) are persisted in `nmc_stats` (`STORAGE.STATS_KEY`, schema `v1`) via `loadStats()`, `saveStats()`, and `clearStats()`.
- **Dynamic Cookie Attributes:**
  - `path=<base-path>`: Derived from `location.pathname` so GitHub Pages project sites (`/neon-maze-chase/`) scope the cookie to the repository subpath rather than leaking across `<user>.github.io`.
  - `max-age=31536000` (`STORAGE.COOKIE_MAX_AGE_SEC`, 1 year).
  - `SameSite=Lax`.
  - Conditional `; Secure` appended only when `location.protocol === 'https:'` so local HTTP testing (`http://127.0.0.1:8080/`) works alongside HTTPS production.
  - **No `domain` attribute:** Omitted intentionally because `github.io` is on the Public Suffix List (PSL).
- **Strict Validation:** `loadHighScore()` parses `nmc_high_score=` and accepts only `/^\d+$/` values that pass `Number.isSafeInteger`, falling back to `0` on missing or tampered values. The Settings modal provides a `Clear High Score` action wired to `clearHighScore()`.

---

## 8. CI, Release & GitHub Pages Workflow (`.github/`)

- **Ephemeral Zero-Build Linting (`.github/workflows/ci.yml`):** Installs `eslint`, `@eslint/js`, `html-validate`, and `stylelint` (`stylelint-config-standard`) ephemerally on the CI runner (`npm install --no-save`) so the repository stays free of `package.json` and `node_modules`. Validates `src/**/*.js` (`eslint.config.mjs`), `styles/**/*.css` (`.stylelintrc.json`), and `index.html`.
- **Secret Scanning:** `secret-scan` runs `gitleaks/gitleaks-action@v2` (`fetch-depth: 0`) on every PR and push to `main`.
- **PR Checks & Dependabot:** `pr-description` enforces `## What`, `## Why`, and `## How` sections (plus `## Proof of Fix` for bug fixes), with an exemption for `dependabot[bot]`. `.github/dependabot.yml` configures weekly grouped `github-actions` updates with a `ci(deps)` prefix.
- **Release-Gated GitHub Pages Deployment (`.github/workflows/release.yml`):**
  1. On PRs, `release-check` in `ci.yml` verifies that any `VERSION` bump has a matching `## [X.Y.Z]` section in `CHANGELOG.md`.
  2. On merge to `main`, `release.yml` reads `VERSION`, verifies `CHANGELOG.md`, skips if tag `vX.Y.Z` already exists, and otherwise creates the annotated tag and GitHub Release (`created == 'true'`).
  3. Only when `needs.release.outputs.created == 'true'` does `deploy-pages` package the static site (`actions/upload-pages-artifact`) and deploy to GitHub Pages (`actions/deploy-pages`, `build_type: workflow`). PRs with `Release Required: No` do not redeploy GitHub Pages.
- **Branch Protection:** `main` requires 1 approving review (`dismiss_stale_reviews: true`), passing `lint` and `secret-scan` checks, owner-only admin bypass (`enforce_admins: false`), and allows external fork PRs.

## 9. Font Selection, Ghost House Immunity & Click Pause (`v1.2.0`)

- **Font Text Support (`src/config.js`, `styles/main.css`, `src/main.js`, `src/renderer.js`):** `FONT_PRESETS` defines four CSP-safe system font stacks (`monospace`, `sans-serif`, `serif`, `system-ui`). Selecting a font updates `--font-family` on `document.documentElement` (HUD/modals) and `state.fontFamily` (Canvas `ctx.font` labels and overlays).
- **Hero Immunity in Ghost House (`src/main.js`, `src/renderer.js`):** `prefs.heroHouseImmunity` (default `false`) prevents non-vulnerable ghosts from taking a life while Pulse's rounded coordinates are on a `TILE.HUB` tile, rendering a dashed green shield ring around Pulse while still allowing vulnerable ghosts to be eaten.
- **Mouse Click Pause / Resume (`src/input.js`, `src/main.js`):** Clicking the game canvas during active gameplay toggles `state.paused` (ignoring touch swipes within `350ms` via `wasRecentSwipe()`, open Settings, and Level Clear transitions).

## 10. Keyboard Shortcuts, Predictable Escape & Help/Tutorial (`v1.2.1` → `v1.4.0`)

- **Global Shortcut Dispatch (`src/main.js`):** `onGlobalKeyDown` is registered on `window` before `createInput()` and uses `event.stopImmediatePropagation()` when handling shortcuts so intercepted keys do not fall through to `src/input.js` directional handlers.
- **Browser Shortcut Preservation:** `Ctrl+R`, `Cmd+R`, `Ctrl+S`, `Cmd+S`, and plain `S` are never intercepted for game restart or Settings, preserving native browser refresh/save and keeping `S` dedicated to `WASD` Down.
- **Typing Guard (`isTypingInInput()`):** Shortcuts are ignored when focus is inside `textarea`, `select`, `[contenteditable]`, or non-`range` `<input>` elements, allowing `R`, `O`, `?`, and `Esc` to continue working after adjusting the HUD volume slider (`#hud-volume`).
- **Shortcut & Escape Bindings (`v1.4.0`):**
  - `R` (no modifiers): Restarts the game during play, pause, or game over (ignored when any modal is open).
  - `O` (no modifiers): Toggles Settings open or closed (ignored when Help or Tutorial is open).
  - `?` (no modifiers): Toggles the **How to Play** (`#help-modal`) overlay (also accessible via `#btn-help` in the HUD).
  - `Escape` (no modifiers): Closes the active modal (Tutorial, Help, or Settings) and restores the previous pause state; during active gameplay pauses the game; while paused resumes the game; on `GAME OVER` does nothing.
  - `Enter` (no modifiers): Resumes from any pause state (and restarts on `GAME OVER`).
- **First-Visit Tutorial (`#tutorial-modal`, `src/storage.js`):** Shows a 3-step quick tutorial on the player's first visit with a **Skip** button (and replayable from Help), persisted via `window.localStorage` (`nmc_tutorial_seen`) with safe `try/catch` fallback.

## 11. Mobile Auto-Fit Maze & Touch UX (`v1.2.2`)

- **Rectangular Auto-Fit (`src/main.js`, `src/maze.js`, `src/renderer.js`, `styles/main.css`):** On coarse-pointer mobile viewports, `.stage` flex-fills the remaining viewport height below the HUD, and `getMazeOptions()` scales the longer axis to the nearest odd integer (up to `55`) using the selected preset (`15`, `21`, or `25`) on the shorter axis. `syncCanvasSize()` and `renderer.js` size and draw separate `boardWidth × boardHeight` dimensions with square tiles.
- **Custom Grid Disabled on Mobile (`src/main.js`):** `isMobileDevice()` hides and disables the `Custom...` option in `#pref-grid-size` and ignores `'custom'` in `applyPrefs()` so mobile users stay on the `15` / `21` / `25` density presets.
- **Full-Pane Swipe & Touch Lock (`styles/main.css`, `src/input.js`, `src/main.js`):** `html, body` and `.game-shell` disable text selection, iOS callouts, and overscroll pull-to-refresh, while `createInput()` attaches to `.game-shell` (excluding `.hud`, `.modal-backdrop`, and form controls) and calls `preventDefault()` on active swipe `touchmove` events.

## 12. Settings Preview & Commit (`v1.6.0`)

- **Draft-Scoped Preview (`src/main.js`, `src/theme.js`, `styles/main.css`):** Opening the Settings modal clones the active `themeManager` state and `prefs` into modal draft state (`draftThemeState`, `draftPrefs`). Theme, font, palette, glow, animation, and UI scale edits update only the draft state, the scoped `.theme-preview` CSS custom properties (`--bg`, `--surface`, `--border`, `--text`, `--muted`, `--cyan`, `--btn-text`, `--font-family`, `data-glow`), the `#theme-preview-canvas`, and the contrast checker (`#pref-contrast-status`), leaving the live game untouched until Apply.
- **Cancel & Reset Semantics:** Closing via `Cancel`, `Escape`, or `O` discards the draft and restores the prior pause state. `Reset Theme` resets only the theme-related draft fields; `Reset to Default` resets all modal draft inputs without committing until Apply.
- **Conditional Restart (`APPLY SETTINGS` vs `APPLY & RESTART`):** `doesDraftRequireRestart()` compares structural run settings (`gridSize`, `startingLives`, `randomizePowerPills`) against active `prefs`. The primary button displays `APPLY & RESTART` only when one of those three settings differs, and `applyPrefs()` restarts the game only when required.

## 13. Tabbed Settings & Accessibility Enhancements (`v1.7.0`)

- **Tabbed Settings Layout (`index.html`, `styles/main.css`, `src/main.js`):** Replaces the single long scrollable settings list with `APPEARANCE`, `ACCESSIBILITY`, and `AUDIO & GAMEPLAY` tabs (`role="tablist"` / `role="tab"` / `role="tabpanel"`) inside a `560px` desktop modal (`94vw` on mobile) with pinned title, tab bar, and action bar.
- **Unified Color Palettes & Non-Color Vulnerable Cue (`src/config.js`, `src/renderer.js`, `src/theme-preview.js`, `src/main.js`):** `COLOR_PALETTES` drives ghost colors, special pill colors (`BONUS`, `STAR`, `LIFE`, `SLOWDOWN`), and HUD semantic variables (`--hud-yellow`, `--hud-green`, `--hud-blue`, `--hud-red`). Vulnerable ghosts render with a dashed outline (`setLineDash([4, 3])`) and wavy scared mouth.
- **OS Reduced-Motion Respect & UI Scale (`src/main.js`, `src/config.js`):** `Animation` defaults to `System (Auto)` via `window.matchMedia('(prefers-reduced-motion: reduce)')` with live change listener and explicit `Full` / `Reduced` overrides. `UI_SCALES` maps `Small (90%)`, `Normal (100%)`, `Large (115%)`, and `Extra Large (130%)`.

## 14. Gameplay Customisation, Difficulty Presets & Controls (`v1.8.0`)

- **Difficulty Presets & Advanced Tuning (`src/config.js`, `src/main.js`, `src/entities/ghost.js`, `src/renderer.js`):** `DIFFICULTY_PRESETS` (`easy`, `normal`, `hard`, plus auto-detected `custom`) sets `ghostSpeed` (`0.75` / `1` / `1.25`), `ghostAggression` (`low` / `normal` / `high` scaling sentinel `epsilon` and `Proxy` chase radius), `pillVisibility` (`normal` / `enhanced` enlarging standard pills with contrast rings and scaling special pills), `gameSpeed` (`0.75` / `1` / `1.25` scaling simulation `dt`), `startingLevel` (`1` / `2` / `3` / `5`), `startingLives`, and `extraLives` (`PILL.LIFE` + even-level bonus lives).
- **4th `CONTROLS` Tab (`index.html`, `styles/main.css`, `src/input.js`, `src/main.js`):**
  - **Keyboard Remapping:** Interactive capture buttons for `up`, `down`, `left`, `right`, `pause`, `restart`, `settings`, and `help` (`DEFAULT_KEYBINDS`), with duplicate-key swap, modifier protection, and `WASD`/`Space` secondary fallback when unbound.
  - **Touch Mode & Sensitivity:** `Swipe` / `D-pad` / `Both` toggles `#touch-dpad` visibility and swipe capture; `SWIPE_SENSITIVITY_PX` maps `low` (`36px`), `normal` (`24px`), and `high` (`14px`).
  - **Gamepad & Vibration:** `pollGamepad()` reads `navigator.getGamepads()` for D-pad and left analog stick movement (`0.4` deadzone) plus confirm/pause/restart buttons, `GAMEPAD_BUTTON_LABELS` formats `Generic` / `Xbox` / `PlayStation` prompts in Help/Tutorial, and `rumble()` triggers `vibrationActuator.playEffect('dual-rumble', ...)` when enabled.

## 15. Convenience, Persistence & Audio Separation (`v1.9.0`)

- **Persistent Settings (`src/storage.js`, `src/main.js`):** Saves `{ version: 1, prefs, theme }` to `window.localStorage` (`nmc_settings`) with strict `sanitizePrefs()` validation on load.
- **Fullscreen Toggle (`index.html`, `src/main.js`):** Adds `#btn-fullscreen` and remappable `fullscreen` keybind (`F`) using the Fullscreen API (`fullscreenchange` synced, hidden when unsupported).
- **Separate SFX & Music Audio (`src/audio.js`, `src/config.js`, `src/main.js`):** Splits `sfxGain` and `musicGain` buses and adds an optional procedural Web Audio music loop (`musicEnabled`, `musicVolume`).
- **Quick Restart Confirmation & Gameplay Reset (`index.html`, `src/main.js`):** Adds `confirmRestart` (`#restart-confirm-modal` when enabled and a run is active) and `#btn-gameplay-reset` (`RESET GAMEPLAY` in `AUDIO & GAMEPLAY`) without affecting appearance or controls.
- **Export / Import Settings (`index.html`, `src/main.js`):** Exports active `{ version: 1, prefs, theme }` as `neon-maze-chase-settings.json` and imports validated JSON files into the Settings preview draft.

## 16. Accessibility, Input Ownership & Resilience (v1.9.1)

- **Keyboard Input Ownership (`src/input.js`, `src/main.js`):** `shouldYieldKeyToFocusedControl(target, key)` ensures focused buttons/switches/links own `Enter`/`Space`, range sliders (`#hud-volume`, modal sliders) own Arrow/Home/End/Page keys, tabs own tab-navigation keys, and text/number/color/select inputs own typing—while preserving gameplay movement and non-conflicting shortcuts when a HUD button retains focus.
- **Modal Accessibility (`src/main.js`, `styles/main.css`):** `prepareModalOpen()`, `finalizeModalClose()`, and `trapModalTab()` manage initial focus entry, `Tab`/`Shift+Tab` focus trapping, `inert` background prevention on `.game-shell`, `Escape` closing, and focus restoration across all four modals (`#prefs-modal`, `#help-modal`, `#tutorial-modal`, `#restart-confirm-modal`).
- **Canvas & HUD Live Regions (`index.html`, `src/main.js`):** `.status-strip` no longer carries `aria-live="polite"`, preventing per-frame `#hud-overdrive-time` updates from interrupting screen readers. `#canvas-status` (`aria-describedby="canvas-status"`) updates only on discrete state/score/lives/level transitions, and `.sr-only` `#game-announcer` (`aria-live="polite"`) announces meaningful gameplay events.
- **Shared Theme Preview & Reduced Motion (`src/theme.js`, `src/theme-preview.js`, `src/renderer.js`):** `resolveWallTheme()` is shared between `renderer.js` and `theme-preview.js`, and `reducedMotion` disables 10Hz/12Hz strobe flickering on expiring special pills, warning-state ghosts, and the HUD Overdrive bar.
- **Viewport, Visibility & Storage Resilience (`src/main.js`, `src/audio.js`, `src/storage.js`):** Handles `visibilitychange` (auto-pausing active runs and suspending/resuming Web Audio), `orientationchange` and `fullscreenchange` canvas resizes, `try/catch` guards around `AudioContext` and `document.cookie`, `#RRGGBB` validation in `cloneThemeState()`, and `migrateSettingsPayload()` for schema compatibility.

## 17. Reliability, Performance & Usability (v1.10.0)

- **Tab Visibility & Audio Recovery (`src/main.js`, `src/audio.js`):** `visibilitychange` and `pagehide` pause active runs, render the `PAUSED` overlay immediately, reset `lastTimestamp`, and suspend Web Audio without auto-resuming on return. `createAudioEngine()` recreates `closed` contexts, listens to `statechange` to resync gain/music, guards `playStandardPill()`/`playSpecialPill()` against `suspended` queuing bursts, and exposes `destroy()`.
- **Storage Failure Handling & Schema v2 Migration (`src/config.js`, `src/storage.js`, `src/main.js`):** `STORAGE.SETTINGS_SCHEMA_VERSION = 2` migrates `v0` flat and `v1` payloads (including legacy `uiScale` `1.1->1.15` and `1.25->1.3`), rejects arbitrary non-settings JSON and unsupported future versions with clear status messages, and surfaces `localStorage` write errors via `#prefs-status` and `#game-announcer`.
- **Gamepad Reconnection & Lifecycle Cleanup (`src/input.js`, `src/main.js`):** `gamepadconnected` and `gamepaddisconnected` track `activeGamepadIndex`, reset edge-detection state to prevent stuck inputs, wrap `navigator.getGamepads()` in `try/catch`, and announce status changes while keeping keyboard and touch active. `init()` registers managed listeners/observers and `cleanup()` cancels `rAF`, timers, and module resources.
- **Settings UX & Mobile D-Pad (`index.html`, `styles/main.css`, `src/main.js`):** Added `#prefs-unsaved-badge` (`UNSAVED CHANGES`) and `data-dirty` Apply state, concise `.pref-desc` descriptions on advanced/non-obvious settings, and `50×48px` (`8px` gap) portrait / `46×44px` (`6px` gap) landscape D-pad targets.
- **Offscreen Maze Layer Caching (`src/renderer.js`):** Caches static background, grid, and maze walls (including `high` glow `shadowBlur`) to an offscreen canvas invalidated only on maze/size/theme/glow changes, and hoists `hexToRgba()` out of pill render loops.

## 18. P3 Enhancements (v2.0.0) & Screen-Reader Gameplay Cues

- **Accessibility Presets (`src/config.js`, `src/main.js`, `index.html`):** `ACCESSIBILITY_PRESETS` (`standard`, `high-contrast`, `colorblind`, `reduced-motion`) coordinate `ghostPalette`, `glowIntensity`, `animationMode`, `uiScale`, and `pillVisibility` without overriding user theme colors. `detectMatchingAccessibilityPreset()` auto-detects `custom` when any individual setting is modified, and integrates with Draft, Apply, Cancel, Reset, Export/Import, and `localStorage` persistence.
- **Game Statistics (`src/storage.js`, `src/main.js`, `index.html`, `styles/main.css`):** `nmc_stats` (`STORAGE.STATS_KEY`) persists validated non-negative integer lifetime counters (`gamesPlayed`, `bestLevel`, `ghostsCaught`, `pillsCollected`, `levelsCleared`) via `loadStats()`, `saveStats()`, and `clearStats()`, alongside per-run `state.sessionStats` displayed in `#stats-modal` (`#btn-stats`).
- **Control-Layout Options (`src/config.js`, `src/main.js`, `styles/main.css`, `index.html`):** Adds `dpadPosition` (`center`, `left`, `right`) and `dpadSize` (`compact`, `standard`, `large`) via `data-dpad-pos` and `data-dpad-size` on `#touch-dpad` while preserving existing keyboard remapping, swipe sensitivity, and gamepad support.
- **Ghost Styles (`src/config.js`, `src/renderer.js`, `src/theme-preview.js`, `src/main.js`, `index.html`):** `GHOST_STYLES` (`classic`, `scalloped`, `neon-ring`) renders cosmetic ghost silhouettes via shared `drawGhostShape()` in both the main renderer and Settings live preview, preserving `ghostPalette`, non-color vulnerable cues, and identical collision/AI behavior.
- **Screen-Reader Gameplay Cues (`src/sr-feedback.js`, `src/main.js`, `index.html`):** `buildCanvasStatusText()` enriches `#canvas-status` with open exits and nearby ghost threat summaries, while `createScreenReaderFeedback()` emits throttled intersection, blocked-turn, threat (`Caution:`/`Danger:`), and nearby vulnerable ghost announcements to `#game-announcer` when `prefs.screenReaderCues` (`#pref-screen-reader-cues`, default `true`) is enabled.
