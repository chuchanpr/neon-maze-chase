# AGENTS.md — Neon Maze Chase

Repository engineering workflow and standards for `f:\Pacman\`.

## Delivery Pipeline

Execute every phase and feature strictly in this order:

1. **Build** — Implement the phase deliverables per the locked spec in `plan/`.
2. **Review** — Audit all changed files for simplification, reusability, edge-case/runtime bugs, and security (XSS, unsafe DOM injection, cookie flags, CSP).
3. **Pre-PR Browser Smoke Test** — Serve the repo over a local HTTP server, open in a live browser, and verify the Canvas renders cleanly with zero console or runtime errors.
4. **Commit + Pull Request** — Commit to a feature branch and open a PR against `main`.
5. **Copilot Review** — Request/wait for Copilot PR review and address all findings.
6. **Post-Copilot Browser Smoke Test** — Re-run the live browser smoke test after Copilot review is clean.
7. **Merge** — Merge the PR into `main`.

## Build Guidelines

- **Simplest Working Solution:** Do not over-engineer or add speculative abstractions.
- **Zero-Build Static Stack:** Vanilla HTML5 Canvas + ES Modules (`index.html`, `styles/`, `src/`). Must run directly on GitHub Pages without a bundler.
- **Minimal Code Comments:** Keep inline comments strictly under 2 lines and free of anything obvious or already known from the code.
- **Documentation in `docs/`:** Put all architecture notes, rationale, and implementation explanations in `docs/`, not in code comments.
- **Revert on Regression:** If a regression is found during reviews or smoke tests, revert the commit and fix the issue cleanly rather than stacking fix-on-fix commits, keeping GitHub history clean.
- **Persistence:** High score only, stored in a browser cookie (`nmc_high_score`) with dynamic `path`, `SameSite=Lax`, and `Secure` on HTTPS (no `domain` attribute).

## Local Smoke Test Command

```powershell
python -m http.server 8080
```

Open `http://127.0.0.1:8080/` in a browser (never `file://`) and verify zero console/page errors.
