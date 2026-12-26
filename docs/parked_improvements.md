# Parked Improvements

Future gameplay and layout improvements parked for upcoming releases.

## 1. Maze Layout — Closed Circuit Limits

- **Configurable cap:** Limit the maze layout to at most `1` or `2` closed circuits, exposed as a controllable option in Settings.
- **Default:** `2` closed circuits.
- **Size constraint:** Any closed circuit in the layout should be very small.

## 2. Docs Directory Consolidation (`docs/`)

- Read and consolidate all documentation in `docs/`:
  - Review `phase-*` reasoning files created during the first version of the game and `repo-ci-release-workflow.md` (added mid-way).
  - Add `docs/architecture.md` to list all architecture notes in one place.
  - Purge or consolidate redundant docs that do not need to be maintained separately (while preserving relevant details already captured in `plan/`).

## 3. Mobile App Packaging (iPhone / Android)

- Package the game as an iPhone and Android app.
- Keep the existing web app unchanged alongside the mobile app build.

## 4. Font Text Support

- Add support for font text.

## 5. Setting Modal

- Add a gear icon to the title.
- Organize into sections for settings:
  - Themes
  - Audio/Video Controls
  - Game preferences
- Give each setting an icon (show the icons in the plan).

## 6. Hero Immunity in Ghost House

- Allow user preference to toggle hero immunity while in the ghost house.

## 7. Pass Through Ghost House

- Allow user preference to toggle allowing the hero to pass through the ghost house.
