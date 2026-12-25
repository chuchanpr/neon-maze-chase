# Phase 1 Architecture — Scaffold & Game Loop

## Overview

Phase 1 establishes the zero-build Vanilla HTML5 Canvas + ES Modules foundation for **Neon Maze Chase**, designed to run identically on a local HTTP server and GitHub Pages.

## File Responsibilities

- **`index.html`**: Semantic shell containing the HUD (`SCORE`, `HIGH SCORE`, `LEVEL`, `LIVES`, Overdrive bar) and the `<canvas id="game-canvas">` element. Loads `src/main.js` as an ES module.
- **`styles/main.css`**: Responsive dark-grid layout using the Neon Cyber-Maze palette (`#070913` base). Sizes the game container to fit both desktop and mobile viewports without scrolling.
- **`src/config.js`**: Frozen configuration constants (`GRID`, `SPEEDS`, `TIMINGS`, `SCORING`, `COLORS`, `STORAGE`) shared across all upcoming modules.
- **`src/main.js`**:
  - Manages responsive canvas sizing using `devicePixelRatio` so lines and entities remain crisp on HiDPI displays.
  - Runs the 60 FPS `requestAnimationFrame` loop with a clamped delta-time (`MAX_DT_SEC = 0.05`) to prevent large simulation jumps when switching browser tabs.
  - Renders the Phase 1 Neon Cyber-Maze grid and animated pulse scaffold to verify rendering and frame pacing before Phase 2 adds maze generation.

## Design Rationale

- **Square Logical Grid (`21x21`)**: Odd dimensions ensure symmetric corridors, outer walls, and a centered Ghost Gang hub in Phase 2.
- **No Bundler / No External Dependencies**: Native ES modules load directly over HTTP/HTTPS, keeping deployment to GitHub Pages zero-config.
- **Security**: No `innerHTML` or dynamic HTML string injection is used; HUD values are updated via `textContent` and Canvas 2D drawing calls.
