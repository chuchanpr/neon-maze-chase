# Parked Improvements

Future gameplay and layout improvements parked for upcoming releases.

## 1. Immunity Pill Timer Stacking

- Consuming an immunity pill while an immunity effect is already active should extend (bump) the remaining time limit rather than resetting it.
- **Example:** If 2 seconds remain on the current immunity timer and a new immunity pill is consumed, the new timer becomes `pill duration + 2 seconds`.

## 2. Maze Layout — Closed Circuit Limits

- **Configurable cap:** Limit the maze layout to at most `1` or `2` closed circuits, exposed as a controllable option in Settings.
- **Default:** `2` closed circuits.
- **Size constraint:** Any closed circuit in the layout should be very small.
