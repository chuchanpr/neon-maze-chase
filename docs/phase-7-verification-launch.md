# Phase 7: Verification & Launch

## End-to-End Verification Matrix

| Check | Scope / Viewport | Result | Notes |
| :--- | :--- | :--- | :--- |
| **HTTP Static Serve** | `python -m http.server 8080` | Pass | All 10 assets (`index.html`, `styles/main.css`, `src/*.js`, `src/entities/*.js`) returned `200 OK` |
| **Desktop Smoke Test** | `1280x800` | Pass | `0` console/runtime errors; `606x606` canvas; HUD (`SCORE`, `HIGH SCORE`, `LEVEL`, `LIVES`, `#overdrive-fill`) rendered cleanly |
| **Controls & Buffering** | Arrows + WASD + `P` / `Space` | Pass | Score advanced `0 -> 60 -> 240 -> 340 -> 380`; `P` & `Space` toggled `PAUSED` overlay and froze score |
| **Mobile Layout & Tap** | `390x844` | Pass | `0` console/runtime errors; `356.80x356.80` canvas and `358.80x56` HUD fit cleanly with no horizontal overflow; tap restarted from Game Over |
| **Cookie Persistence** | `nmc_high_score` across reload | Pass | `HIGH SCORE` persisted at `380` after page reload while `SCORE` reset to `0` |
| **Maze & Pill Engine** | Level 1 vs Level 2+ (`node`) | Pass | Level 1: `206` Standard, `4` Power, `3` Bonus pills; `77` wall tile differences vs Level 2 |
| **Ghost Gang & Overdrive** | `src/config.js`, `src/entities/ghost.js` | Pass | 4 roles (`hunter`, `ambusher`, `flanker`, `roamer`), constant `5.6` tiles/sec, `8000ms` Overdrive (`2000ms` warning), combo `200->400->800->1600` |

## GitHub Pages Readiness

- **Zero-Build Static Stack:** Uses Vanilla HTML5 Canvas + ES Modules (`index.html`, `styles/main.css`, `src/`) with no bundler or Node runtime dependencies.
- **Relative Asset Paths:** `index.html` references `styles/main.css` and `src/main.js` without leading slashes so the app works both at `/` and under `/neon-maze-chase/`.
- **Strict CSP:** `index.html` enforces `default-src 'self'; script-src 'self'; style-src 'self';`.
- **Cookie Scoping:** `src/storage.js` omits `domain` (safe for `github.io` Public Suffix List), computes `path` dynamically from `location.pathname` (e.g. `/neon-maze-chase/`), and sets `SameSite=Lax` plus `; Secure` on HTTPS.
- **Deployment Status:** `gh api repos/chuchanpr/neon-maze-chase/pages` returned `404 Not Found` prior to merge (Pages not yet enabled on the repository). After PR #8 merges to `main`, GitHub Pages can be enabled on branch `main` (`/`) via repository Settings -> Pages or `gh api -X POST repos/chuchanpr/neon-maze-chase/pages`.

## Launch Checklist

- [x] Pre-PR desktop (`1280x800`) and mobile (`390x844`) browser smoke tests passed with `0` errors
- [x] Static asset, CSP, and cookie security audit passed
- [ ] PR #8 opened, Copilot review addressed, and post-review smoke test passed
- [ ] PR #8 merged to `main` and GitHub Pages deployment checked
- [ ] `plan_v100.md` updated and archived to `plan/archive/plan_v100.md`
