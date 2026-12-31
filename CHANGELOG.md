# Changelog

All notable changes to **Neon Maze Chase** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.2] - 2026-12-31

### Added
- **Queue Z Pill After Immunity (`src/config.js`, `src/storage.js`, `src/main.js`, `index.html`):** Added `#pref-queue-slowdown` (`QUEUE Z PILL AFTER IMMUNITY`, default `OFF`; `Easy` preset `ON`, `Normal` and `Hard` presets `OFF`). When enabled, Z pills (`PILL.SLOWDOWN`) collected while Overdrive is active stack `+8000 ms` onto `queuedSlowdownMs` and activate automatically when Overdrive expires, with screen-reader announcements.

## [2.0.1] - 2026-12-27

### Added
- **Screen Reader Gameplay Cues (`src/sr-feedback.js`, `index.html`, `src/main.js`):** Added `#pref-screen-reader-cues` (`SCREEN READER CUES`, default `ON`) and throttled intersection, blocked-turn, threat, and nearby vulnerable ghost announcements to `#game-announcer`, plus richer open-exit and threat summaries in `#canvas-status`.

### Fixed
- **Touch D-Pad Activation (`src/main.js`):** Deduplicated `pointerdown` and synthetic `click` events on `#touch-dpad` buttons while preserving keyboard `Enter`/`Space` activation.

### Documentation
- **Architecture & README Consistency (`docs/architecture.md`, `README.md`):** Updated module responsibilities, input handling, renderer/offscreen caching, audio lifecycle, persistence/schema v2, and accessibility/screen-reader cue documentation to match the current implementation, and fixed duplicate section numbering.

## [2.0.0] - 2026-12-27

### Added
- **Accessibility Presets (`src/config.js`, `index.html`, `src/main.js`):** Added `#pref-accessibility-preset` (`Standard`, `High Contrast`, `Colorblind-Safe`, `Low Motion`, and auto-detected `Custom`) coordinating palette, glow, animation mode, UI scale, and pill visibility with live descriptions and full Draft/Apply/Cancel/Reset/Export/Import support.
- **Game Statistics (`src/config.js`, `src/storage.js`, `index.html`, `styles/main.css`, `src/main.js`):** Added `#btn-stats` HUD button and `#stats-modal` displaying **Lifetime** (`Games Played`, `High Score`, `Best Level`, `Ghosts Caught`, `Pills Collected`, `Levels Cleared`) and **Current Run** statistics persisted in `localStorage` (`nmc_stats`) with corruption fallback and `RESET STATS`.
- **Control-Layout Options (`src/config.js`, `index.html`, `styles/main.css`, `src/main.js`):** Added `D-PAD POSITION` (`Center`, `Left`, `Right`) and `D-PAD SIZE` (`Compact`, `Standard`, `Large`) in the `CONTROLS` tab for mobile/touch comfort while preserving existing keybinds, swipe sensitivity, and gamepad support.
- **Ghost Styles (`src/config.js`, `src/renderer.js`, `src/theme-preview.js`, `index.html`, `src/main.js`):** Added `GHOST STYLE` (`Classic`, `Retro Scalloped`, `Neon Ring`) in the `APPEARANCE` tab, sharing `drawGhostShape()` between the live game and Settings preview while preserving all colorblind palettes, non-color vulnerable cues, and gameplay behavior.

## [1.10.0] - 2026-12-27

### Added
- **Unsaved-Settings Indicator (`index.html`, `styles/main.css`, `src/main.js`):** Added `#prefs-unsaved-badge` (`UNSAVED CHANGES`) and `data-dirty` highlight on `#btn-prefs-apply` comparing live draft values against applied settings across all tabs, resets, imports, cancel, and apply.
- **Advanced-Setting Descriptions (`index.html`, `styles/main.css`):** Added concise `.pref-desc` explanations for Glow Intensity, Animation, Ghost Speed, Ghost Aggression, Pill Visibility, Game Speed, Immunity Pill (Affects House), Hero Immunity in Ghost House, Randomize Immunity Pills, and Swipe Sensitivity.
- **Settings Schema v2 Migration (`src/config.js`, `src/storage.js`, `src/main.js`):** Added `STORAGE.SETTINGS_SCHEMA_VERSION = 2` with explicit migration from legacy flat (`v0`) and `v1` payloads (including legacy `uiScale` `1.1`/`1.25` mapping), strict validation rejecting arbitrary non-settings JSON, and clear user feedback for unsupported future versions or `localStorage` write failures.
- **Gamepad Reconnection & Lifecycle Cleanup (`src/input.js`, `src/audio.js`, `src/main.js`):** Added `gamepadconnected`/`gamepaddisconnected` listeners with `activeGamepadIndex` tracking, `try/catch` around `navigator.getGamepads()`, `audio.destroy()`, and centralized `cleanup()` teardown for animation frames, timers, `ResizeObserver`, and global listeners.
- **Offscreen Maze Layer Caching (`src/renderer.js`):** Cached the static background, grid, and maze walls (including `high` glow `shadowBlur`) to an offscreen canvas invalidated only on maze/size/theme/glow changes, and hoisted per-frame `hexToRgba()` allocations out of pill loops.

### Improved
- **Tab Visibility & Audio Recovery (`src/main.js`, `src/audio.js`):** Added `pagehide` handling and immediate `PAUSED` render on backgrounding, `ctx.state === 'closed'` recreation, `statechange` gain/music resync, and `ctx.state === 'running'` guards in `playStandardPill()`/`playSpecialPill()` to prevent queued tone bursts on resume.
- **Mobile D-Pad Touch Targets (`styles/main.css`):** Increased portrait D-pad buttons to `50×48px` (`8px` gap) and short-landscape buttons to `46×44px` (`6px` gap) with `user-select: none` and tap-highlight suppression.

## [1.9.1] - 2026-12-27

### Fixed
- **Keyboard Input Ownership (`src/input.js`, `src/main.js`):** Added `shouldYieldKeyToFocusedControl()` so focused buttons, switches, tabs, sliders, inputs, and selects retain their native keys (`Enter`/`Space` on buttons, Arrow keys on range sliders, typing in inputs) without interfering with gameplay or custom keybinds.
- **Modal Accessibility (`src/main.js`, `styles/main.css`):** Added initial focus entry, `Tab`/`Shift+Tab` focus trapping, `inert` background prevention on `.game-shell`, `Escape` closing, and focus restoration across Settings, Help, Tutorial, and Restart Confirmation dialogs.
- **Canvas Accessibility & HUD Announcements (`index.html`, `styles/main.css`, `src/main.js`):** Removed `aria-live="polite"` from `.status-strip` so per-frame Overdrive countdowns no longer interrupt screen readers; added `#canvas-status` (`aria-describedby`) and `#game-announcer` (`aria-live="polite"`) for discrete state and event announcements.
- **Theme Preview Accuracy (`src/theme.js`, `src/theme-preview.js`, `src/renderer.js`, `styles/main.css`):** Shared `resolveWallTheme()` between the live game renderer and Settings preview, mirrored `high` glow `shadowBlur` and CSS glow, and replaced hardcoded preview badge colors with `--hud-green`.
- **Consistent Focus Visibility (`styles/main.css`):** Added project-wide `:focus-visible` outlines across all HUD, modal, tab, settings, and D-pad controls.
- **Reduced-Motion Canvas Consistency (`src/renderer.js`, `src/main.js`):** Disabled 10Hz/12Hz strobe flickering on expiring special pills, warning-state vulnerable ghosts, and the HUD Overdrive bar when reduced motion is active, and passed `theme`/`glowFactor`/`reducedMotion` to paused hero rendering.
- **Mobile Orientation, Viewport & Resilience (`src/main.js`, `src/audio.js`, `src/storage.js`, `src/theme.js`, `styles/main.css`):** Added `orientationchange` and `fullscreenchange` canvas resizes, safe-area modal padding, compact landscape D-pad sizing, `visibilitychange` auto-pause + audio suspend/resume, `try/catch` cookie and `AudioContext` guards, hex color validation in `cloneThemeState()`, and `migrateSettingsPayload()` schema normalization.

## [1.9.0] - 2026-12-27

### Added
- **Persistent Settings (`src/storage.js`, `src/main.js`):** Saved player preferences and theme configuration in `window.localStorage` (`nmc_settings`) with schema validation/clamping on startup, while keeping high scores in `document.cookie` (`nmc_high_score`).
- **Export / Import Settings (`index.html`, `styles/main.css`, `src/main.js`):** Added `EXPORT` and `IMPORT` JSON controls in the Settings modal footer to back up or load settings into the live preview draft.
- **Fullscreen Toggle (`index.html`, `src/config.js`, `src/main.js`):** Added `#btn-fullscreen` to the HUD and a remappable `F` keybind (`DEFAULT_KEYBINDS.fullscreen`) synced with `fullscreenchange`.
- **Separate SFX & Music Volume + Background Music (`src/audio.js`, `src/config.js`, `index.html`, `src/main.js`):** Split `sfxGain` and `musicGain` buses and added an optional procedural Web Audio background music loop with independent `Music` toggle and `Music Volume` slider.
- **Quick Restart Confirmation & Gameplay Reset (`index.html`, `src/main.js`):** Added an optional `Confirm Quick Restart` setting (`#restart-confirm-modal`) and a dedicated `RESET GAMEPLAY` button (`#btn-gameplay-reset`) in `AUDIO & GAMEPLAY` that leaves appearance and controls untouched.
- **Docs, Help & Tutorial Updates (`index.html`, `src/main.js`, `README.md`, `docs/architecture.md`, `AGENTS.md`):** Updated `#help-modal`, `#tutorial-modal`, and documentation to reflect all new convenience features and `localStorage` persistence.

## [1.8.0] - 2026-12-27

### Added
- **Difficulty Presets & Advanced Gameplay Tuning (`index.html`, `src/config.js`, `src/main.js`, `src/entities/ghost.js`, `src/renderer.js`):** Added `Easy`, `Normal (100%)`, `Hard`, and `Custom` difficulty presets alongside collapsible Advanced Gameplay Tuning (`Ghost Speed` 75%/100%/125%, `Ghost Aggression` Low/Normal/High, `Pill Visibility` Normal/Enhanced, `Game Speed` 75%/100%/125%, `Starting Level` 1/2/3/5, and `Extra Lives` Enabled/Disabled).
- **Controls Settings Tab (`index.html`, `styles/main.css`, `src/input.js`, `src/main.js`):** Added a 4th `CONTROLS` tab supporting interactive Keyboard Remapping (movement + Pause/Restart/Settings/Help), Touch Control Mode (`Swipe`, `D-pad`, `Both`) with an on-screen `#touch-dpad`, Swipe Sensitivity (`Low`, `Normal`, `High`), Gamepad Support (`Generic`, `Xbox`, `PlayStation`) with D-pad/analog-stick polling, and Gamepad Vibration (`On`/`Off`).
- **Dynamic Help, Tutorial & Documentation (`index.html`, `src/main.js`, `README.md`, `docs/architecture.md`):** Updated `#help-modal` and `#tutorial-modal` to reflect active keybindings, touch mode, and gamepad button labels.

## [1.7.0] - 2026-12-27

### Added
- **Tabbed Settings Layout (`index.html`, `styles/main.css`, `src/main.js`):** Reorganized Settings into `APPEARANCE`, `ACCESSIBILITY`, and `AUDIO & GAMEPLAY` tabs with keyboard navigation and a wider (`560px`) desktop modal.
- **Unified Colorblind-Safe Palettes & Non-Color Vulnerable Cue (`src/config.js`, `src/renderer.js`, `src/theme-preview.js`, `src/main.js`):** Extended `COLOR_PALETTES` across ghosts, special pills, and HUD semantic colors (`--hud-yellow`, `--hud-green`, `--hud-blue`, `--hud-red`), and added a dashed outline + wavy scared mouth to vulnerable ghosts.
- **OS Reduced-Motion Respect (`src/main.js`, `index.html`):** Added `System (Auto)` default animation mode listening to `prefers-reduced-motion: reduce` alongside explicit `Full` and `Reduced` overrides.
- **Tutorial HUD & Docs Updates (`index.html`, `README.md`, `docs/architecture.md`):** Updated Tutorial steps to highlight vulnerable ghost non-color cues and tabbed Settings/Accessibility options.

### Changed
- **HUD & UI Scale (`src/config.js`, `index.html`, `src/main.js`):** Updated scale presets to `Small (90%)`, `Normal (100%)`, `Large (115%)`, and `Extra Large (130%)`.

## [1.6.0] - 2026-12-27

### Changed
- **Settings Preview & Commit Model (`src/main.js`, `src/theme.js`, `styles/main.css`, `index.html`):** Theme, font, color, ghost palette, glow, animation, and UI scale changes now update only the scoped live preview while Settings is open, leaving the live game untouched until Apply.
- **Cancel & Reset Semantics (`src/main.js`):** `Cancel` (and `Escape` / `O`) discards all pending draft changes; `Reset Theme` resets only the theme-related draft; `Reset to Default` resets all modal draft inputs without committing until Apply.
- **Conditional Restart & Dynamic Apply Label (`src/main.js`, `index.html`):** The primary action button dynamically displays `APPLY SETTINGS` or `APPLY & RESTART` and restarts the game only when structural run settings (`Grid Size`, `Starting Lives`, `Randomize Immunity Pills`) change.

## [1.5.0] - 2026-12-27

### Added
- **Custom Accent & Maze Wall Colors (`src/theme.js`, `src/renderer.js`, `src/theme-preview.js`, `index.html`, `src/main.js`):** Added per-scheme custom accent color (`--cyan`, Hero, Power Pills) and an independent maze wall color override (`Auto (Per-Level)` or `Custom`).
- **Ghost Palette Presets (`src/config.js`, `src/renderer.js`, `src/theme-preview.js`, `index.html`, `src/main.js`):** Added `Classic Neon`, `Pastel`, `High Contrast`, and `Colorblind-Safe` ghost palettes.
- **Visual Accessibility Controls (`src/renderer.js`, `styles/main.css`, `index.html`, `src/main.js`):** Added Glow Intensity (`Off` / `Low` / `Medium` / `High`), Animation mode (`Full` / `Reduced`), and UI Scale (`90%` / `100%` / `110%` / `125%`).
- **Expanded 6-Category Contrast Checker (`src/theme.js`, `index.html`, `styles/main.css`, `src/main.js`):** Expanded contrast evaluation to cover `Main Text`, `Muted Text`, `Button Text`, `Input Borders`, `HUD Labels`, and `Game Objects` with per-item ratios and pass/fail status.

## [1.4.0] - 2026-12-27

### Added
- **How to Play Help Overlay (`index.html`, `styles/main.css`, `src/main.js`):** Added a `?` HUD button (`#btn-help`) and `?` keyboard shortcut to open the `#help-modal` (`HOW TO PLAY`) overlay listing all controls (`Move`, `Pause`, `Resume`, `Restart`, `Settings`, `Help`) and core gameplay rules.
- **First-Visit Quick Tutorial (`index.html`, `styles/main.css`, `src/storage.js`, `src/main.js`):** Added an optional 3-step first-visit tutorial (`#tutorial-modal`) with a **Skip** button and `Replay Tutorial` option in Help, persisted via `localStorage` (`nmc_tutorial_seen`).

### Changed
- **Browser Shortcut Preservation (`src/main.js`, `index.html`):** Stopped intercepting `Ctrl+R`, `Cmd+R`, `Ctrl+S`, `Cmd+S`, and plain `S`. Kept `R` for restart and `O` for Settings.
- **Predictable `Escape` & `Enter` Behaviour (`src/main.js`, `src/renderer.js`):** `Escape` now closes active modals (retaining the previous game state), pauses active gameplay, resumes when paused, and does nothing on `GAME OVER`. `Enter` resumes from any pause state.

## [1.3.0] - 2026-12-27

### Added
- **Vertical Immunity Pill Scaling (`src/maze.js`):** Increased the immunity (`PILL.POWER`) pill count by `+1` for every `25%` increase in vertical maze rows above Classic `21` rows (`+1` at `>= 27` rows, `+2` at `>= 32` rows), supporting both corner/edge and quadrant-randomized placement.
- **Google Sans Default Font (`index.html`, `src/config.js`, `src/main.js`, `styles/main.css`):** Added Google Fonts `Google Sans` support with updated CSP and `system-ui` fallback, and set it as the default font.
- **HUD & Gameplay Status Enhancements (`index.html`, `styles/main.css`, `src/main.js`):**
  - Bolded HUD labels (`SCORE`, `HIGH SCORE`, `LEVEL`, `LIVES`).
  - Added a brief score-change pop animation on `#hud-score`, a `NEW RECORD` badge when beating the high score during a run, a level-transition announcement (`LVL X!`), and small heart life icons alongside the numeric `LIVES` count.
  - Added a `.status-strip` above the maze displaying the live gameplay state (`READY`, `PLAYING`, `PAUSED`, `LEVEL CLEARED`, `GAME OVER`) alongside the Overdrive bar and remaining seconds (`0.0s`).
- **Visible Reset Buttons (`index.html`, `styles/main.css`):** Added reset SVG icons and high-contrast cyan `.btn-reset` styling to `RESET THEME` and `RESET TO DEFAULT` in Settings, and aligned the Theme Live Preview HUD with bold labels and the status strip.

## [1.2.4] - 2026-12-27

### Added
- **Theme Contrast Checker & Independent Reset Theme (`index.html`, `styles/main.css`, `src/theme.js`, `src/main.js`):** Added a live WCAG 2.1 contrast checker in the Settings `THEMES` section showing `AA PASS` (`>= 4.5:1`) or `LOW CONTRAST (< 4.5:1)` with a one-click high-contrast text-color suggestion (`#000000` / `#ffffff`) that never silently overrides user-chosen colors, plus an independent `RESET THEME` button that restores Appearance, Theme, and Font without resetting gameplay or audio preferences.

## [1.2.3] - 2026-12-27

### Added
- **Live Theme Preview Panel (`index.html`, `styles/main.css`, `src/theme-preview.js`, `src/main.js`):** Added a compact live preview panel immediately below the theme controls in Settings, displaying a miniature neon maze, Pulse, a ghost, standard and power pills, sample HUD indicators (`SCORE`, `LEVEL`, `LIVES`), and an overlaid mini settings dialogue card that updates instantly on any Appearance, Theme, Font, Background, or Text Color change without requiring Apply & Restart.

## [1.2.2] - 2026-12-26

### Fixed
- **Mobile Auto-Fit Maze & Touch UX (`index.html`, `styles/main.css`, `src/input.js`, `src/maze.js`, `src/renderer.js`, `src/main.js`):** Fitted the maze to the available mobile browser pane by computing aspect-matched odd `(cols, rows)` dimensions from the selected preset (`15`, `21`, or `25`), added `viewport-fit=cover` safe-area padding, locked text selection and pull-to-refresh (`overscroll-behavior: none`, `user-select: none`, `touch-action: none`), moved swipe listeners to `.game-shell` (ignoring HUD/modal targets) so swipes anywhere in the pane register, and hid/disabled the `Custom...` grid size option on mobile devices.

## [1.2.1] - 2026-12-26

### Added
- **Keyboard Shortcuts for Restart & Settings (`src/main.js`, `index.html`):** Added `R`, `Ctrl+R`, and `Cmd+R` to restart the game during play, pause, or game over (ignored while Settings is open or when typing in inputs), and `Ctrl+S`, `Cmd+S`, and `S` (plain `S` when paused, game over, or Settings is open so WASD Down `S` remains intact during gameplay) alongside `O` to toggle Settings. Updated HUD button tooltips to show `(R)` and `(O / S)`.

## [1.2.0] - 2026-12-26

### Added
- **Font Text Support (`index.html`, `styles/main.css`, `src/config.js`, `src/main.js`, `src/renderer.js`):** Added a session-scoped `FONT` selector in Settings (`Monospace`, `Sans-Serif`, `Serif`, `System UI`) applied via `--font-family` to both HUD/UI typography and Canvas `ctx.font` rendering.
- **Hero Immunity in Ghost House (`index.html`, `src/main.js`, `src/renderer.js`):** Added a session-scoped `HERO IMMUNITY IN GHOST HOUSE` toggle in Settings (default `OFF`). When enabled, Pulse cannot lose a life to non-vulnerable ghosts while on a ghost house (`TILE.HUB`) tile and displays a dashed protective ring, while still able to consume vulnerable ghosts.
- **Mouse Click Pause / Resume (`src/input.js`, `src/main.js`, `src/renderer.js`):** Clicking anywhere on the game canvas during active gameplay now toggles pause/resume (ignoring touch swipes and respecting open Settings or Level Clear states).

## [1.1.0] - 2026-12-26

### Added
- **Settings Modal Overhaul (`index.html`, `styles/main.css`, `src/main.js`):** Added a gear icon to the `SETTINGS` modal title, organized settings into `THEMES`, `AUDIO / VIDEO CONTROLS`, and `GAME PREFERENCES` sections, added an icon and `Default:` label for every setting, replaced checkboxes with `ON` / `OFF` switch buttons, and added a `RESET TO DEFAULT` button (preserving High Score).
- **HUD Restart Button (`index.html`, `src/main.js`):** Added a Restart icon button next to `SETTINGS` in the HUD to reset score to `0`, level to `1`, and lives to the configured `STARTING LIVES` preference.
- **Slowdown Pill (`src/config.js`, `src/maze.js`, `src/entities/hero.js`, `src/entities/ghost.js`, `src/renderer.js`, `src/main.js`):** Added a timed `zzz` slowdown pill (`PILL.SLOWDOWN`, `+100` pts, `10s` lifetime, `14s–24s` cooldown) that slows active non-vulnerable ghosts to `0.5×` speed for `8` seconds.

## [1.0.9] - 2026-12-26

### Added
- **Randomized Immunity Pill Placement (`index.html`, `src/maze.js`, `src/main.js`):** Added a session-scoped `RANDOMIZE IMMUNITY PILLS` checkbox in Settings (default off). When enabled, the 4 immunity (`PILL.POWER`) pills spawn at randomized `TILE.CORRIDOR` locations—1 per maze quadrant, excluding `heroSpawn` and the ghost hub—using the maze's seeded RNG.

## [1.0.8] - 2026-12-26

### Changed
- **Release-Gated GitHub Pages Deployment (`.github/workflows/release.yml`):** Added a `deploy-pages` job (`actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`) gated on `needs.release.outputs.created == 'true'` so GitHub Pages deploys only when a PR bumping `VERSION` and `CHANGELOG.md` is merged to `main` and creates a new release tag.
- **Workflow & Documentation Sync:** Updated `.agents/skills/plan-workflow/SKILL.md`, `.agents/skills/build-workflow/SKILL.md`, `AGENTS.md`, `docs/repo-ci-release-workflow.md`, `CONTRIBUTING.md`, and `README.md` to document release-gated GitHub Pages deployments and require an explicit `Release Required` decision in locked plans.

## [1.0.7] - 2026-12-26

### Changed
- **Immunity Pill Timer Stacking (`src/main.js`):** Consuming an immunity (power) pill while immunity is already active now extends `state.overdriveMs` by the level's pill duration instead of resetting it, updates `state.overdriveMaxMs` to match the stacked total for smooth HUD bar drainage, and preserves `state.ghostComboIndex` across stacked pills.

## [1.0.6] - 2026-12-26

### Added
- **Theme Engine (`src/theme.js`):** Session-scoped theme engine defaulting to `System` (`prefers-color-scheme`), with curated presets (`Classic`, `Midnight Paper`, `Slate Ivory`) and `Custom` background/text color pickers while preserving neon maze, hero, and ghost colors.
- **Even-Level Bonus Life:** Clearing an even level starting at Level 2 awards `+1` life (capped at `9`) and displays `+1 BONUS LIFE` on the `LEVEL CLEAR` overlay.
- **Pause-at-Level-Start Setting:** Levels now start paused by default (`Pause at Level Start` configurable in Settings) and resume on `Space`, `P`, `Enter`, canvas tap, or any directional key/swipe.

### Changed
- **Pause UX & Resume Animation:** Hides ghosts while paused so the maze is uncluttered, renders the hero above the overlay with a pulsing highlight ring, and plays a `2000ms` scale-down (`1.65×` → `1.0×`) resume animation.
- **Per-Sentinel Ghost Speeds:** Applied distinct `speedMultiplier` values (`Cipher: 1.00`, `Vector: 0.92`, `Glitch: 0.86`, `Proxy: 0.80`) on top of base + level speed, with returning and vulnerable ghosts moving at `0.5×` their own base speed.

## [1.0.5] - 2026-12-25

### Added
- **Web Audio Pill Sounds & Volume Controls:** Zero-asset Web Audio synthesizer (`src/audio.js`) with distinct sounds for standard vs. special pills (`POWER`, `BONUS`, `STAR`, `LIFE`), live HUD mute toggle + volume slider, and synchronized Settings controls.
- **Immunity Pill (House Vulnerability):** Session preference (default `ON`) allowing Power/Immunity Pills to make `waiting` and `cooldown` house ghosts vulnerable and consumable in place (resetting their `3s` cool-off timer).
- **Colored HUD Header Values:** Score (Yellow), High Score (Green), Level (Blue), and dynamic Lives coloring (Red at `0`, Yellow at `1`, Green when `> 1`).

### Changed
- **Settings Rename & Gear Icon:** Renamed HUD `PREFS` button to `SETTINGS` with an inline SVG gear icon and updated the modal title to `SETTINGS`.

## [1.0.4] - 2026-12-25

### Added
- **Staggered Ghost Release:** Ghosts now release from the hub every `3s` in order `Red (Cipher) > Orange (Glitch) > Green (Proxy) > Purple (Vector)`, with `Cipher` active immediately.
- **Consumed Ghost Return & Cool-Off:** Consumed vulnerable ghosts return to their hub spawn via shortest-path BFS at `0.5×` speed (rendered as floating eyes, non-colliding), then wait `3s` in cool-off before re-entering chase.
- **Hero Wedge Mouth & Chomping Animation:** Pulse now renders with a directional wedge mouth that chomps smoothly while moving and stays slightly open when idle.
- **Custom Grid Size in Preferences:** Added a `Custom...` option in Preferences revealing a numeric input (`15–35`, normalized to odd square sizes).

### Changed
- **Default Starting Lives:** Changed default starting lives from `3` to `2`.

## [1.0.2] - 2026-12-25

### Added
- **Warp Tunnels:** Two opposite-edge portal pairs per maze (top–bottom and left–right) usable by both Hero and Ghosts, with pulsing neon portal markers.
- **Star Pill (`300` pts):** Timed 5-pointed neon star pill spawning randomly throughout gameplay for 10 seconds (unlimited spawns per run).
- **`+1` Life Pill:** Timed circle-enclosed `+1` extra-life pill spawning once per level for 10 seconds, allowing lives up to 9.
- **Preferences Modal (`PREFS` / `O`):** Session-only Grid Size (`15×15`, `21×21`, `25×25`), Starting Lives (`1–5`), and `Clear High Score` (`nmc_high_score` cookie reset).

### Changed
- **Dynamic Maze & Level Scaling:** Generalized Hub/spawn/renderer geometry for any odd grid size `>= 15`, added per-level Ghost speed scaling, Overdrive duration scaling, maze loop variation, and subtle per-level wall palettes.

## [1.0.1] - 2026-12-25

### Added
- `README.md` with gameplay controls, local run instructions, and repository layout.
- `CONTRIBUTING.md` documenting the fork-and-PR workflow, smoke test, lint checks, and `main` branch protection policy.
- `VERSION` and `CHANGELOG.md` for SemVer release tracking.
- GitHub Actions CI workflow (`.github/workflows/ci.yml`) with ESLint, `html-validate`, Stylelint, Gitleaks secret scanning, and PR `VERSION`/`CHANGELOG.md` validation.
- GitHub Actions Release workflow (`.github/workflows/release.yml`) to tag and publish GitHub Releases from `VERSION` and `CHANGELOG.md`.
- `eslint.config.mjs` and `.stylelintrc.json` for zero-build static linting.
- `docs/repo-ci-release-workflow.md` documenting CI/CD and release architecture.

### Changed
- Updated `AGENTS.md` and `.agents/skills/build-workflow/SKILL.md` with structured review comment assessment/resolution steps and `main` branch sync on cleanup.

## [1.0.0] - 2026-12-25

### Added
- Initial zero-build release of Neon Maze Chase (`index.html`, `styles/main.css`, `src/`), including 21x21 maze, hero movement and buffered input, 4 Ghost Gang sentinels, Overdrive mode, HUD, Canvas renderer, and `nmc_high_score` cookie persistence.
