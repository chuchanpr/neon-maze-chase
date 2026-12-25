# Changelog

All notable changes to **Neon Maze Chase** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
