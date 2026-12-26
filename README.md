# Neon Maze Chase

A zero-build, retro-neon arcade maze chase game built with vanilla HTML5 Canvas and ES Modules. Runs directly in any modern browser or on GitHub Pages with no bundler or runtime dependencies.

**Play Online:** [Play Neon Maze Chase on GitHub Pages](https://chuchanpr.github.io/neon-maze-chase/)

## Gameplay & Controls

- **Move:** `Arrow` keys or `WASD` (touch swipe supported on mobile)
- **Start / Restart:** `Space` or `Enter`
- **Pause / Resume:** `P` or `Esc`
- **Pills:**
  - **Standard Pills** (`10` pts): Clear all pills in the maze to advance to the next level.
  - **Power Pills** (`50` pts): Trigger **Overdrive** mode (`8s`), turning the Ghost Gang vulnerable (`200` / `400` / `800` / `1600` combo points).
  - **Bonus Pills** (`150` pts): Periodically spawn in the maze for extra points.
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
