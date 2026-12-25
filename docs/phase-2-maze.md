# Phase 2 Maze Engine — Braided Maze & Pill Placement

## Overview

`src/maze.js` generates a unique, fully connected `21x21` braided maze for every level via `createMaze(level, seed)`. It enforces wall boundaries through `getValidDirections(tileX, tileY)` and places Standard, Power, and Bonus pills across walkable corridors.

## Grid & Hub Structure

- **Odd-Lattice Carving (`21x21`)**: Outer border tiles (`x = 0`, `x = 20`, `y = 0`, `y = 20`) remain `TILE.WALL`. Corridors are carved on odd coordinates `(1, 3, ..., 19)` using a randomized recursive backtracker with a `mulberry32` PRNG (`seed` defaults to a per-level random value so every run and level is unique).
- **Central Ghost Gang Hub**: Tiles `(9..11, 9..11)` are reserved as `TILE.HUB` during spanning-tree carving and then opened with four cardinal exits at `(9, 8)`, `(11, 12)`, `(8, 11)`, and `(12, 9)`. Each exit connects directly to an odd-lattice corridor cell, preventing ghosts from ever getting trapped.

## Braided Loop Carving & Connectivity Guarantee

- **Dead-End Removal**: After the spanning tree is carved, `braidMaze()` inspects every odd-lattice cell outside the hub. Any dead end (walkable neighbor count `<= 1`) carves a bridge through one adjacent wall to another non-hub odd cell.
- **Extra Loops**: Non-dead-end odd cells also have a `14%` chance to carve an additional bridge, creating multiple flanking routes and avoiding linear corridors.
- **BFS Verification**: `isFullyConnected()` runs a Breadth-First Search from `HERO_SPAWN` (`(9, 17)`) across all non-wall tiles and verifies that 100% of walkable tiles (including the Ghost Gang hub and all four exits) are reachable.

## Pill Placement Logic

- **Power Pills (`+50 pts`, `PILL.POWER`)**: Placed at the 4 strategic corner odd-lattice tiles: `(1, 1)`, `(19, 1)`, `(1, 19)`, and `(19, 19)`.
- **Bonus Pills (`+150 pts`, `PILL.BONUS`)**: 2–3 pills placed on high-risk central corridor junctions (Manhattan distance `4..7` from hub center `(10, 10)`, sorted by walkable neighbor degree after shuffling).
- **Standard Pills (`+10 pts`, `PILL.STANDARD`)**: Placed on all remaining `TILE.CORRIDOR` tiles, excluding `HERO_SPAWN`, `TILE.HUB` interior tiles, Power Pill tiles, and Bonus Pill tiles.

## Boundary & Movement API

- `isWalkable(tileX, tileY)`: Returns `true` only for in-bounds non-wall tiles.
- `getValidDirections(tileX, tileY)`: Returns the subset of cardinal directions (`UP`, `DOWN`, `LEFT`, `RIGHT`) whose neighbor tile is walkable, returning `[]` if the source tile itself is a wall or out of bounds.
- `consumePill(tileX, tileY)`: Clears a pill on pickup and decrements `remainingStandardPills` for standard pills.
