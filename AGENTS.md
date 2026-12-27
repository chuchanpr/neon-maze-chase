# AGENTS.md — Neon Maze Chase

Repository engineering workflow and standards for `f:\Pacman\`.

## Planning Workflow

Execute before implementing any new feature, phase, or architectural change:

1. **Explore & Prove:** Audit `AGENTS.md`, then research feasibility, hosting/runtime constraints, and technical approach first; bring concrete evidence before locking any spec or design.
2. **Grill with Questions:** Ask the user clarifying questions on all open requirements, including whether a new SemVer release (`VERSION` + `CHANGELOG.md` bump and GitHub Pages deployment) is required; never build a plan on assumptions or choose user preferences silently.
3. **Lock & Save Plan:**
   - Decide target code and plan directories.
   - Save the locked spec/plan to `plan/` using versioned naming: `plan_v001.md` (`001` = `0.0.1`).
   - Record `Release Required: Yes` or `Release Required: No` explicitly in the plan so the build workflow knows whether to bump `VERSION` and `CHANGELOG.md`.
   - **Versioning:** Bump the lower digit (`v002`, `v003`, ...) for minor features/updates; bump the higher digit (`v100`) for the first launch and GitHub commit.
   - **Parked Improvements:** If the plan implements any item from `docs/parked_improvements.md`, explicitly note the item(s) in the plan.

## Delivery Pipeline (Build Workflow)

Execute every phase and feature strictly in this order using an isolated **Git worktree** for each feature/phase:

1. **Build (in Git Worktree)** — Create a dedicated worktree and feature branch from `main`; implement per the locked plan in `plan/`. If the plan implements any item from `docs/parked_improvements.md`, remove the implemented item(s) from `docs/parked_improvements.md` and renumber the remaining items sequentially.
2. **Review** — Audit all changed files against `AGENTS.md` for compliance, simplification, reusability, edge-case/runtime bugs, and security issues (XSS, unsafe DOM injection, cookie flags, CSP).
3. **Pre-PR Browser Smoke Test** — Serve over a local HTTP server and verify in a live browser with zero console/runtime errors. Capture screenshots of at least the default Light Mode and Dark Mode states and attach/reference them in the PR before merge.
4. **Commit + PR** — Commit and open a PR against `main` using the required PR format:
   - Bump `VERSION` (SemVer `X.Y.Z`) and add a matching `## [X.Y.Z]` section in `CHANGELOG.md` whenever the PR should trigger a new GitHub Release and GitHub Pages deployment upon merge.
   - **Never** open a PR with an empty body or rely on `gh pr create --fill` alone.
   - Always pass `--body-file` (or explicit `--body`) containing `## What`, `## Why`, `## How`, and (for bug fixes) `## Proof of Fix`:
     - **What:** Summary of changes.
     - **Why:** Problem or goal addressed.
     - **How:** Implementation approach.
     - **Proof of Fix (required for bug fixes):** Command output, test/repro evidence, or browser verification proving the bug is resolved.
   - Immediately verify the created PR body is non-empty (e.g., `gh pr view <num> --json body`) and populate/fix it with `gh pr edit` before requesting Copilot review if anything is missing.
5. **Copilot Review** — Wait for/request Copilot PR review and address all findings:
   - Assess every review comment/finding before acting (real issue, regression, security bug, or spec violation).
   - Ask the user's preference if a finding would alter game behavior or the locked plan.
   - Explore the codebase to find the simplest path if a fix is needed, or revert and fix cleanly on regression.
   - Always reply to every review comment (explaining the fix or why no change was made) and resolve all inline review threads.
6. **Post-Copilot Browser Smoke Test** — Re-run the live browser smoke test after Copilot review is clean, re-capturing default Light Mode and Dark Mode screenshots if visual or UI changes were made.
7. **Merge** — Merge the PR into `main`.
8. **Clean Up** — After merge:
   - Update the plan's status line (e.g., `Status: Built PR #<number> merged to main`).
   - Archive the completed plan into `plan/archive/`.
   - Remove the local Git worktree and delete the feature branch from both local and remote (`origin`).
   - Sync local `main` (`git checkout main && git pull --ff-only origin main` and `git fetch --prune`).

## Build Guidelines

- **Simplest Working Solution:** Do not over-engineer or add speculative abstractions.
- **Zero-Build Static Stack:** Vanilla HTML5 Canvas + ES Modules (`index.html`, `styles/`, `src/`). Must run directly on GitHub Pages without a bundler.
- **Minimal Code Comments:** Keep inline comments strictly under 2 lines and free of anything obvious or already known from the code.
- **Documentation in `docs/`:** Put all architecture notes, rationale, and implementation explanations in `docs/`, not in code comments.
- **Revert on Regression:** If a regression is found during reviews or smoke tests, revert the commit and fix the issue cleanly rather than stacking fix-on-fix commits, keeping GitHub history clean.
- **Persistence:** High score is stored in a browser cookie (`nmc_high_score`) with dynamic `path`, `SameSite=Lax`, and `Secure` on HTTPS (no `domain` attribute). User settings/theme (`nmc_settings`) and first-visit tutorial state (`nmc_tutorial_seen`) are stored in `window.localStorage` with `try/catch` fallbacks.

## Local Smoke Test Command

```powershell
python -m http.server 8080
```

Open `http://127.0.0.1:8080/` in a browser (never `file://`) and verify zero console/page errors.
