# Changelog

All notable changes to **Neon Maze Chase** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
