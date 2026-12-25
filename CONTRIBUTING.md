# Contributing to Neon Maze Chase

Thank you for contributing! Neon Maze Chase uses a **zero-build static stack** (`index.html`, `styles/`, `src/`). Do not introduce bundlers, transpilers, or runtime npm dependencies into the game.

## Fork-and-PR Workflow

1. **Fork** `chuchanpr/neon-maze-chase` and create a feature branch from `main`.
2. **Keep changes minimal and focused.** Place architecture notes and rationale in `docs/` rather than long inline comments.
3. **Run the local smoke test** before opening a PR:
   ```powershell
   python -m http.server 8080
   ```
   Open `http://127.0.0.1:8080/` in a browser and confirm the game renders and plays with zero console or page errors.
4. **Ensure CI checks pass:**
   - JavaScript (`src/**/*.js`) must pass ESLint (`eslint.config.mjs`).
   - `index.html` must pass `html-validate`.
   - `styles/**/*.css` must pass Stylelint (`.stylelintrc.json`).
   - No secrets or credentials (checked by Gitleaks).
   - If bumping `VERSION`, update `CHANGELOG.md` with a matching `## [X.Y.Z]` section (merging a PR with both bumped triggers a GitHub Release and GitHub Pages deployment).
   - PR descriptions must pass the `pr-description` CI check (`## What`, `## Why`, `## How`, plus `## Proof of Fix` for bug fixes).

## Pull Request Format

Use the following structure in your PR description (pre-populated by `.github/PULL_REQUEST_TEMPLATE.md` and enforced by CI):

```markdown
## What
Summary of changes.

## Why
Problem or goal addressed.

## How
Implementation approach.

## Proof of Fix
(Required for bug fixes) Command output, test/repro evidence, or browser verification proving the bug is resolved.
```

## Branch Protection & Merge Policy

- `main` requires **1 approving review** (stale reviews dismissed on new pushes) and passing **`lint`** and **`secret-scan`** CI checks.
- Admin bypass on `main` is restricted to the repository owner (`chuchanpr`).
- Forking is enabled for external contributions.
