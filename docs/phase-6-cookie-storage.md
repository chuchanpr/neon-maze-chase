# Phase 6: Cookie Storage (`src/storage.js`)

## Overview

Phase 6 adds persistent High Score storage using browser cookies via `src/storage.js`, integrated into `src/main.js`. Only the high score is persisted (`STORAGE.HIGH_SCORE_COOKIE` = `nmc_high_score`), keeping the app free of backend services, accounts, or `localStorage` preference bloat.

## Cookie Attribute Design

`saveHighScore(score)` and `clearHighScore()` build cookie attributes dynamically from the runtime environment:

- **`path=<base-path>`**: Derived from `location.pathname` (preserving trailing `/` or stripping the filename segment such as `index.html`). On GitHub Pages project sites (`https://<user>.github.io/<repo>/`), this scopes the cookie to `/<repo>/` instead of leaking across other repositories on the same user domain. Locally on `http://127.0.0.1:8080/`, it resolves to `/`.
- **`max-age=31536000`**: Configured via `STORAGE.COOKIE_MAX_AGE_SEC` in `src/config.js` so the high score persists for 1 year across browser restarts.
- **`SameSite=Lax`**: Standard first-party cookie policy compatible with modern Chrome, Firefox, Safari, and Edge.
- **Conditional `Secure`**: Appended only when `location.protocol === 'https:'`. This ensures GitHub Pages enforces `Secure` in production while local HTTP testing (`http://127.0.0.1:8080/`) still allows `document.cookie` writes.
- **No `domain` attribute**: `github.io` is on the Public Suffix List (PSL). Setting `domain=github.io` or an explicit mismatched domain causes browsers to reject the cookie. Omitting `domain` defaults safely to the exact host (`<user>.github.io` or `127.0.0.1`).

## Parsing & Validation (`loadHighScore`)

`loadHighScore()` splits `document.cookie` on `;`, trims each entry, and matches the exact `nmc_high_score=` prefix. The decoded value must match `/^\d+$/` and parse as a safe non-negative integer (`Number.isSafeInteger`). Missing, malformed, or tampered values safely fall back to `0`.

## Integration (`src/main.js`)

- **Startup:** `state.highScore` initializes directly from `loadHighScore()`.
- **During play:** `addScore(delta)` calls `saveHighScore(state.score)` immediately whenever `state.score > state.highScore`, keeping the cookie and `HIGH SCORE` HUD synchronized.
- **Restarts & cookie clearing:** `restartGame()` resets `state.score` while preserving `state.highScore`. Clearing browser cookies causes `loadHighScore()` to return `0` on the next page load.
