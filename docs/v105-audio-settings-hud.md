# v1.0.5 — Pill Sounds, Immunity Pill House Vulnerability, Settings Rename & HUD Colors

## Overview

Version `1.0.5` adds synthesized retro audio, configurable house-ghost vulnerability during Overdrive, a renamed `SETTINGS` modal with a gear icon, and color-coded HUD header values while keeping the zero-build static ES module stack, strict CSP (`default-src 'self'; script-src 'self'; style-src 'self';`), and cookie-only high-score persistence (`nmc_high_score`).

## Architecture & Rationale

### 1. Zero-Asset Web Audio Engine (`src/audio.js`)
- Uses `window.AudioContext || window.webkitAudioContext` lazily initialized on user interaction (`audio.unlock()` on keydown/tap/HUD audio controls) so browsers' autoplay policies are respected without external audio assets.
- Routes short oscillator envelopes through a master `GainNode` scaled by `enabled ? volume : 0` with smooth `setTargetAtTime` transitions to prevent clicks.
- Differentiates standard pill blips (`playStandardPill()`) from special pill chimes (`playSpecialPill()`, used for `POWER`, `BONUS`, `STAR`, and `LIFE`).
- HUD speaker toggle (`#btn-sound-toggle`) and volume slider (`#hud-volume`) update `prefs` and `audio` live without pausing or restarting gameplay, and stay synchronized with the Settings modal.

### 2. Immunity Pill House Vulnerability (`src/entities/ghost.js`, `src/main.js`)
- `ghost.setVulnerable(isVulnerable, { includeHouse })` allows `waiting` and `cooldown` ghosts inside the ghost house to become `vulnerable` when `prefs.immunityPillAffectsHouse` is `true` (default), while keeping them stationary in their house mode until their timer expires.
- `returning` ghosts (already eaten and heading back to the hub) remain non-vulnerable.
- When a vulnerable house ghost is consumed in `handleGhostCollisions()`, `ghost.resetHouseCooldown()` awards the next combo score and resets its `3s` `cooldown` timer in place inside the house.
- `src/renderer.js` already renders any non-`returning` ghost with `ghost.vulnerable === true` in the vulnerable cyan/flashing style, making house vulnerability immediately visible.

### 3. Settings Rename & Colored HUD Values (`index.html`, `styles/main.css`, `src/main.js`)
- Replaced `PREFS` with an inline SVG gear icon + `SETTINGS` label on `#btn-prefs` and updated `#prefs-title` to `SETTINGS`, keeping existing element IDs intact to minimize churn.
- Added static HUD value colors (`#hud-score` yellow, `#hud-high-score` green, `#hud-level` blue) and dynamic `data-tone` coloring on `#hud-lives` (`danger` red at `0`, `warn` yellow at `1`, `ok` green when `> 1`).
