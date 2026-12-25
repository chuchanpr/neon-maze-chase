# Parked Improvements

Future gameplay and layout improvements parked for upcoming releases.

## 1. Immunity Pill Timer Stacking

- Consuming an immunity pill while an immunity effect is already active should extend (bump) the remaining time limit rather than resetting it.
- **Example:** If 2 seconds remain on the current immunity timer and a new immunity pill is consumed, the new timer becomes `pill duration + 2 seconds`.

## 2. Maze Layout — Closed Circuit Limits

- **Configurable cap:** Limit the maze layout to at most `1` or `2` closed circuits, exposed as a controllable option in Settings.
- **Default:** `2` closed circuits.
- **Size constraint:** Any closed circuit in the layout should be very small.

## 3. Randomized Pill Placement (User Preference)

- Allow a user preference in Settings to randomize the locations of user/immunity pills in the maze instead of placing them only in the corners.
- **Default:** Off (standard corner placement).

## 4. Docs Directory Consolidation (`docs/`)

- Read and consolidate all documentation in `docs/`:
  - Review `phase-*` reasoning files created during the first version of the game and `repo-ci-release-workflow.md` (added mid-way).
  - Add `docs/architecture.md` to list all architecture notes in one place.
  - Purge or consolidate redundant docs that do not need to be maintained separately (while preserving relevant details already captured in `plan/`).
