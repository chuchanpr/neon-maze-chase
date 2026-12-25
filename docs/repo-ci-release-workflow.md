# Repository CI, Release, and Workflow Infrastructure

## Zero-Build Linting

Neon Maze Chase ships as a zero-build static ES Module app (`index.html`, `styles/`, `src/`). To avoid adding `package.json`, `node_modules`, or a bundler to the repository, `.github/workflows/ci.yml` installs `eslint`, `@eslint/js`, `html-validate`, and `stylelint` (`stylelint-config-standard`) ephemerally on the CI runner via `npm install --no-save`.

- `eslint.config.mjs` enforces ES2022+ browser module rules on `src/**/*.js`.
- `.stylelintrc.json` validates `styles/**/*.css` against `stylelint-config-standard`.
- `html-validate` checks `index.html` for valid markup and accessibility attributes.

## Secret Scanning

The `secret-scan` job runs `gitleaks/gitleaks-action@v2` with full git history (`fetch-depth: 0`) on every PR and push to `main` to block committed credentials or tokens.

## PR-Driven SemVer Releases

1. A PR bumping `VERSION` (plaintext `X.Y.Z`) must also add a matching `## [X.Y.Z]` section in `CHANGELOG.md`; the `release-check` job enforces this on PRs.
2. When merged to `main`, `.github/workflows/release.yml` reads `VERSION`, skips if tag `vX.Y.Z` already exists, extracts the matching section from `CHANGELOG.md`, pushes an annotated tag, and publishes a GitHub Release via `gh release create`.

## Dependabot

`.github/dependabot.yml` configures weekly grouped updates for `github-actions` workflows with a `ci(deps)` commit prefix. Dependabot PRs (`dependabot[bot]`) are exempt from the `pr-description` check in `.github/workflows/ci.yml`.

## Branch Protection

`main` is protected with 1 required approving review (`dismiss_stale_reviews: true`), required status checks (`lint`, `secret-scan`), owner-only admin bypass (`enforce_admins: false`), and forking enabled for external PRs.

## Build Workflow Updates

- **Review Assessment & Resolution (Step 5):** Every review finding is evaluated for real impact, user preference is requested if behavior/spec would change, fixes follow the simplest path (or revert cleanly on regression), and every comment receives a reply with its thread resolved.
- **Clean Up & Sync (Step 8):** Local `main` is fast-forward pulled and remote-tracking branches are pruned after merging and removing the worktree.
