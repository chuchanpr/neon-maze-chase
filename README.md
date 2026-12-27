# Neon Maze Chase

A zero-build, retro-neon arcade maze chase game built with vanilla HTML5 Canvas and ES Modules. Runs directly in any modern browser or on GitHub Pages with no bundler or runtime dependencies.

**Play Online:** [Play Neon Maze Chase on GitHub Pages](https://chuchanpr.github.io/neon-maze-chase/)

## Gameplay & Controls

- **Move:** `Arrow` keys or `WASD` (remappable in Settings; touch `Swipe`, on-screen `D-pad`, or `Both`; Gamepad D-pad / Left Stick)
- **Start / Restart:** `Space` or `Enter` on Game Over (`R` to restart anytime, or Gamepad `Y`/`△`/`Btn 4`)
- **Pause / Resume:** `P`, `Esc`, `Space`, `Enter` (to resume), click/tap the game canvas, or Gamepad `Start`/`Menu`/`Options`
- **Settings:** `O` (`Esc` to close and retain previous game state) — 4 tabs: `APPEARANCE`, `ACCESSIBILITY`, `AUDIO & GAMEPLAY` (including `Easy` / `Normal` / `Hard` / `Custom` Difficulty Presets & Advanced Tuning), and `CONTROLS` (Keyboard Remapping, Touch Mode & Sensitivity, Gamepad Prompt Style & Vibration)
- **Help / How to Play:** `?` or the `?` HUD button (`Esc` to close; dynamically reflects current keybinds, touch mode, and gamepad prompts; includes an optional first-visit tutorial with **Skip**)
- **Pills:**
  - **Standard Pills** (`10` pts): Clear all pills in the maze to advance to the next level.
  - **Immunity / Power Pills** (`50` pts): Trigger **Overdrive** mode (with live countdown), turning the Ghost Gang vulnerable (`200` / `400` / `800` / `1600` combo points). Base `4` pills scale up by `+1` per `25%` increase in vertical maze rows above Classic `21` rows.
  - **Bonus Pills** (`150` pts): Spawn near the central hub for extra points.
  - **Timed Special Pills:** **Star** (`300` pts), **`+1` Life** (up to `9` lives), and **Slowdown** (`100` pts, `0.5×` ghost speed for `8s`).
- **HUD & Themes:** Bold HUD labels with score pop animation, `NEW RECORD` badge, level transition announcement, heart life icons, live gameplay status (`READY`, `PLAYING`, `PAUSED`, `LEVEL CLEARED`, `GAME OVER`), Web Audio sound toggle & volume slider, **Google Sans** default font, and a tabbed live-preview Theme & Accessibility Engine (custom accent & wall colors, unified ghost/pill/HUD colorblind-safe palettes, non-color vulnerable ghost cues, glow intensity, OS-aware reduced animation, HUD & UI scale `90%`–`130%`, and a 6-category WCAG contrast checker).
- **Ghost Gang Sentinels:** `Cipher` (hunter), `Vector` (ambusher), `Glitch` (flanker), and `Proxy` (roamer).
- **High Score Persistence:** Stored locally in a single browser cookie (`nmc_high_score`) with `SameSite=Lax` and `Secure` on HTTPS.

## Run Locally

Serve the repository root over HTTP (never open `index.html` directly via `file://`, as ES modules require an HTTP origin):

```powershell
python -m http.server 8080
```

Then open `http://127.0.0.1:8080/` in your browser.

## Repository Layout

- `index.html` — Game shell, HUD, and strict Content Security Policy
- `styles/main.css` — Responsive neon HUD and Canvas stage layout
- `src/` — Game loop, maze, input, renderer, cookie storage, and entity modules
- `docs/` — Consolidated architecture reference (`architecture.md`) and parked improvements
- `.github/workflows/` — Automated lint, secret scanning, SemVer release, and release-gated GitHub Pages deployment workflows
- `VERSION` & `CHANGELOG.md` — Semantic versioning and release history
- `CONTRIBUTING.md` — Fork-and-PR workflow, lint expectations, and branch policy
