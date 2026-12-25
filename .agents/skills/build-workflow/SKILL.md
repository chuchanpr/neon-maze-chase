---
name: build-workflow
description: Strict 8-step worktree-based build and delivery workflow from isolated feature branch creation through review, browser smoke tests, PR (What/Why/How), Copilot review, merge, and cleanup. Use when implementing any locked plan or feature.
---

# Build Workflow

Execute every phase and feature strictly in this order using an isolated **Git worktree**.

## 1. Build (in Git Worktree)

- Create a dedicated worktree and feature branch from `main` (e.g., `git worktree add -b feat/<slug> .worktrees/<slug> main`).
- When running `git` commands from the main repo root instead of opening `.worktrees/<slug>` as the workspace, use `git -C .worktrees/<slug> <subcommand>` rather than chaining `cd .worktrees/<slug>; git ...` so command prefixes stay allowlist-friendly.
- Implement strictly per the locked plan in `plan/` and the Build Guidelines in `AGENTS.md`:
  - Simplest working solution; no speculative abstractions.
  - Minimal inline comments (strictly under 2 lines, nothing obvious).
  - Architecture notes, rationale, and explanations in `docs/`.
  - If the plan includes any item from `docs/parked_improvements.md`, remove the implemented item(s) from `docs/parked_improvements.md` and renumber the remaining items sequentially.

## 2. Review

- Audit all changed files against `AGENTS.md` (zero-build static stack, simplest working solution, minimal inline comments under 2 lines, rationale in `docs/`, persistence/cookie rules).
- Audit all changed files for:
  - Simplification and reusability.
  - Edge-case and runtime bugs.
  - Security issues (XSS, unsafe DOM injection, cookie flags, CSP).

## 3. Pre-PR Browser Smoke Test

- Serve the worktree over a local HTTP server (`python -m http.server 8080` from the worktree root).
- Open `http://127.0.0.1:8080/` in a live browser (never `file://`).
- Verify the app/Canvas renders cleanly with zero console or runtime errors.
- Capture screenshots of at least the default Light Mode and Dark Mode states and attach/reference them in the PR before merge.

## 4. Commit + PR

- If the locked plan specifies `Release Required: Yes` (or the PR should publish a new release and deploy to GitHub Pages), bump `VERSION` (SemVer `X.Y.Z`) and add a matching `## [X.Y.Z]` section in `CHANGELOG.md` before opening the PR. GitHub Pages deploys from `.github/workflows/release.yml` only when a PR merged to `main` creates a new version tag.
- Commit changes on the feature branch and push to `origin` (using `git -C .worktrees/<slug>` if running from the main repo root).
- **Never** open a PR with an empty body or rely on `gh pr create --fill` alone without a structured description.
- Open a PR against `main` directly from the repo root using `gh pr create --head <branch> --base main --title "..." --body-file <path>` (or explicit `--body "..."`) without prepending `cd`, using the required PR format:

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

- Immediately verify the created PR body from the repo root with `gh pr view <num> --json body`, confirming `## What`, `## Why`, and `## How` are present and non-empty (plus `## Proof of Fix` when the PR addresses a bug, e.g., `fix:` title or `fix/` / `bugfix/` branch). If anything is missing, fix it with `gh pr edit <num>` before requesting Copilot review.

## 5. Copilot Review

- Request or wait for Copilot PR review and address all findings:
  1. Assess every review comment/finding before acting: determine if it causes a real issue, regression, security bug, or spec violation.
  2. Ask the user's preference if a finding would alter game behavior or the locked plan.
  3. Explore the codebase to find the simplest path if a fix is needed.
  4. Implement the simplest path to fix (or revert and fix cleanly on regression — never stack fix-on-fix commits).
  5. Always reply to every review comment (explaining the fix or why no change was made) and resolve all inline review threads.

## 6. Post-Copilot Browser Smoke Test

- Re-run the live browser smoke test after Copilot review is clean and all feedback is resolved.
- Re-capture default Light Mode and Dark Mode screenshots if any visual or UI changes were made during review.

## 7. Merge

- Merge the PR into `main` once checks, Copilot review, and smoke test pass.

## 8. Clean Up

After the PR is merged into `main`:
1. Update the plan's status line (e.g., `Status: Built PR #<number> merged to main`).
2. Archive the completed plan into `plan/archive/` (e.g., `plan/archive/plan_v004.md`).
3. Remove the local Git worktree (`git worktree remove .worktrees/<slug>`).
4. Delete the feature branch from both local (`git branch -d <branch>`) and remote (`git push origin --delete <branch>`).
5. Sync local `main` (`git checkout main && git pull --ff-only origin main` and `git fetch --prune`).
