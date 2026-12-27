# Neon Maze Chase

A zero-build, retro-neon arcade maze chase game built with vanilla HTML5 Canvas and ES Modules. Runs directly in any modern browser or on GitHub Pages with no bundler or runtime dependencies.

**Play Online:** [Play Neon Maze Chase on GitHub Pages](https://chuchanpr.github.io/neon-maze-chase/)

## Gameplay & Controls

- **Move:** `Arrow` keys or `WASD` (remappable in Settings; touch `Swipe`, on-screen `D-pad`, or `Both`; Gamepad D-pad / Left Stick)
- **Start / Restart:** `Space` or `Enter` on Game Over (`R` to restart anytime, optional confirmation in Settings, or Gamepad `Y`/`△`/`Btn 4`)
- **Fullscreen:** `F` (remappable in Settings) or the Fullscreen HUD button
- **Pause / Resume:** `P`, `Esc`, `Space`, `Enter` (to resume), click/tap the game canvas, or Gamepad `Start`/`Menu`/`Options`
- **Settings:** `O` (`Esc` to close and retain previous game state) — persisted in `localStorage` (`nmc_settings`, schema `v2` with automatic migration and storage-error feedback) across visits with JSON **Export / Import**, live **Unsaved Changes** indicator, 4 tabs: `APPEARANCE` (including **Ghost Style**: `Classic`, `Retro Scalloped`, `Neon Ring`), `ACCESSIBILITY` (including **Accessibility Presets**: `Standard`, `High Contrast`, `Colorblind-Safe`, `Low Motion`, and auto-`Custom`, plus **Screen Reader Cues**), `AUDIO & GAMEPLAY` (separate SFX & Music volume, `Easy` / `Normal` / `Hard` / `Custom` Difficulty Presets, Advanced Tuning with inline descriptions, Quick Restart Confirmation, and independent `RESET GAMEPLAY`), and `CONTROLS` (Keyboard Remapping including Fullscreen, Touch Mode `Swipe` / `D-pad` / `Both`, **D-Pad Position** `Center` / `Left` / `Right` & **D-Pad Size** `Compact` / `Standard` / `Large`, Swipe Sensitivity, Gamepad Prompt Style, Reconnect Recovery & Vibration)
- **Statistics:** Compact **Statistics** modal (`#btn-stats` HUD button) tracking **Lifetime** (`Games Played`, `High Score`, `Best Level`, `Ghosts Caught`, `Pills Collected`, `Levels Cleared`) and **Current Run** metrics in `localStorage` (`nmc_stats`), with independent `RESET STATS`
- **Help / How to Play:** `?` or the `?` HUD button (`Esc` to close; dynamically reflects current keybinds, touch mode, and gamepad prompts; includes an optional first-visit tutorial with **Skip**)
- **Pills:**
  - **Standard Pills** (`10` pts): Clear all pills in the maze to advance to the next level.
  - **Immunity / Power Pills** (`50` pts): Trigger **Overdrive** mode (with live countdown), turning the Ghost Gang vulnerable (`200` / `400` / `800` / `1600` combo points). Base `4` pills scale up by `+1` per `25%` increase in vertical maze rows above Classic `21` rows.
  - **Bonus Pills** (`150` pts): Spawn near the central hub for extra points.
  - **Timed Special Pills:** **Star** (`300` pts), **`+1` Life** (up to `9` lives), and **Slowdown** (`100` pts, `0.5×` ghost speed for `8s`).
- **HUD, Accessibility & Themes:** Bold HUD labels with score pop animation, `NEW RECORD` badge, level transition announcement, heart life icons, live gameplay status (`READY`, `PLAYING`, `PAUSED`, `LEVEL CLEARED`, `GAME OVER`), screen-reader canvas status (`#canvas-status`), discrete event and gameplay-cue announcements (`#game-announcer` via **Screen Reader Cues**) separated from per-frame Overdrive countdowns, project-wide `:focus-visible` indicators, modal focus trapping (`inert` background + focus restoration), Web Audio sound toggle & volume slider with tab-visibility auto-pause/audio recovery, **Google Sans** default font, and a tabbed live-preview Theme & Accessibility Engine (custom accent & wall colors, unified ghost/pill/HUD colorblind-safe palettes, non-color vulnerable ghost cues, glow intensity, OS-aware reduced animation across CSS and Canvas, HUD & UI scale `90%`–`130%`, and a 6-category WCAG contrast checker).
- **Ghost Gang Sentinels:** `Cipher` (hunter), `Vector` (ambusher), `Glitch` (flanker), and `Proxy` (roamer).
- **Persistence:** High score is stored in a browser cookie (`nmc_high_score`) with `SameSite=Lax` and `Secure` on HTTPS; player preferences and theme settings are saved in `localStorage` (`nmc_settings`), and lifetime gameplay statistics are saved in `localStorage` (`nmc_stats`).

## Run Locally

Serve the repository root over HTTP (never open `index.html` directly via `file://`, as ES modules require an HTTP origin):

```powershell
python -m http.server 8080
```

Then open `http://127.0.0.1:8080/` in your browser.

## Repository Layout

- `index.html` — Game shell, HUD, and strict Content Security Policy
- `styles/main.css` — Responsive neon HUD and Canvas stage layout
- `src/` — Game loop, maze, input, renderer, storage, audio, theme, screen-reader feedback, and entity modules
- `docs/` — Consolidated architecture reference (`architecture.md`) and parked improvements
- `.github/workflows/` — Automated lint, secret scanning, SemVer release, and release-gated GitHub Pages deployment workflows
- `VERSION` & `CHANGELOG.md` — Semantic versioning and release history
- `CONTRIBUTING.md` — Fork-and-PR workflow, lint expectations, and branch policy
