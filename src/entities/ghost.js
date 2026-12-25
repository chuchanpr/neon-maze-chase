import { COLORS, SPEEDS } from '../config.js';
import { DIRECTIONS } from '../maze.js';

const CENTER_EPSILON = 1e-6;
const AMBUSHER_LOOKAHEAD = 4;
const ROAMER_CHASE_RADIUS = 6;

const SENTINEL_DEFS = Object.freeze([
  Object.freeze({
    id: 'cipher',
    name: 'Cipher',
    role: 'hunter',
    color: COLORS.GHOST_CIPHER,
    epsilon: 0.2,
    hubOffset: Object.freeze({ dx: 0, dy: -1 }),
  }),
  Object.freeze({
    id: 'vector',
    name: 'Vector',
    role: 'ambusher',
    color: COLORS.GHOST_VECTOR,
    epsilon: 0.22,
    hubOffset: Object.freeze({ dx: -1, dy: 0 }),
  }),
  Object.freeze({
    id: 'glitch',
    name: 'Glitch',
    role: 'flanker',
    color: COLORS.GHOST_GLITCH,
    epsilon: 0.25,
    hubOffset: Object.freeze({ dx: 1, dy: 0 }),
  }),
  Object.freeze({
    id: 'proxy',
    name: 'Proxy',
    role: 'roamer',
    color: COLORS.GHOST_PROXY,
    epsilon: 0.35,
    hubOffset: Object.freeze({ dx: 0, dy: 1 }),
  }),
]);

function isAtTileCenter(x, y) {
  return (
    Math.abs(x - Math.round(x)) <= CENTER_EPSILON &&
    Math.abs(y - Math.round(y)) <= CENTER_EPSILON
  );
}

function isOppositeDirection(a, b) {
  return Boolean(a && b && a.dx === -b.dx && a.dy === -b.dy);
}

function hasDirection(validDirs, targetDir) {
  return Boolean(targetDir && validDirs.some((dir) => dir.name === targetDir.name));
}

function getNextCenter(x, y, dir) {
  const nextX = dir.dx > 0 ? Math.floor(x) + 1 : dir.dx < 0 ? Math.ceil(x) - 1 : x;
  const nextY = dir.dy > 0 ? Math.floor(y) + 1 : dir.dy < 0 ? Math.ceil(y) - 1 : y;
  return { nextX, nextY };
}

function manhattan(ax, ay, bx, by) {
  return Math.abs(ax - bx) + Math.abs(ay - by);
}

function wrappedManhattan(ax, ay, bx, by, cols, rows) {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.min(dx, cols - dx) + Math.min(dy, rows - dy);
}

function getSpawnPosition(ghostHub, offset) {
  return {
    x: Math.max(ghostHub.minX, Math.min(ghostHub.maxX, ghostHub.x + offset.dx)),
    y: Math.max(ghostHub.minY, Math.min(ghostHub.maxY, ghostHub.y + offset.dy)),
  };
}

function computeTarget(def, maze, hero, cipherGhost, roamTarget) {
  const heroX = Math.round(hero.x);
  const heroY = Math.round(hero.y);

  if (def.role === 'hunter') {
    return { x: heroX, y: heroY };
  }

  if (def.role === 'ambusher') {
    const dx = hero.dir ? hero.dir.dx : 0;
    const dy = hero.dir ? hero.dir.dy : 0;
    return {
      x: heroX + dx * AMBUSHER_LOOKAHEAD,
      y: heroY + dy * AMBUSHER_LOOKAHEAD,
    };
  }

  if (def.role === 'flanker') {
    const aheadX = heroX + (hero.dir ? hero.dir.dx * 2 : 0);
    const aheadY = heroY + (hero.dir ? hero.dir.dy * 2 : 0);
    const cipherX = cipherGhost ? Math.round(cipherGhost.x) : maze.ghostHub.x;
    const cipherY = cipherGhost ? Math.round(cipherGhost.y) : maze.ghostHub.y;
    return {
      x: aheadX * 2 - cipherX,
      y: aheadY * 2 - cipherY,
    };
  }

  return roamTarget;
}

function pickDirection(validDirs, currentDir, tileX, tileY, target, vulnerable, epsilon, maze) {
  if (validDirs.length === 0) return null;

  const nonReversing = validDirs.filter((dir) => !isOppositeDirection(dir, currentDir));
  const candidates = nonReversing.length > 0 ? nonReversing : validDirs;

  if (candidates.length === 1) return candidates[0];
  if (Math.random() < epsilon) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  let bestDir = candidates[0];
  let bestScore = vulnerable ? -Infinity : Infinity;

  for (const dir of candidates) {
    const next = maze.getStepTarget(tileX, tileY, dir);
    const dist = wrappedManhattan(next.x, next.y, target.x, target.y, maze.cols, maze.rows);
    const jittered = dist + (Math.random() - 0.5) * 0.35;
    if (vulnerable ? jittered > bestScore : jittered < bestScore) {
      bestScore = jittered;
      bestDir = dir;
    }
  }

  return bestDir;
}

function createGhost(def, ghostHub) {
  const spawn = getSpawnPosition(ghostHub, def.hubOffset);
  const state = {
    x: spawn.x,
    y: spawn.y,
    dir: null,
    vulnerable: false,
    roamTarget: { x: 1, y: 1 },
  };

  function respawn(hub) {
    const pos = getSpawnPosition(hub, def.hubOffset);
    state.x = pos.x;
    state.y = pos.y;
    state.dir = null;
    state.vulnerable = false;
  }

  function setVulnerable(isVulnerable) {
    if (isVulnerable && !state.vulnerable && state.dir) {
      const reversed = DIRECTIONS.find((d) => d.dx === -state.dir.dx && d.dy === -state.dir.dy);
      if (reversed) state.dir = reversed;
    }
    state.vulnerable = isVulnerable;
  }

  function refreshRoamTarget(maze, hero) {
    const heroX = Math.round(hero.x);
    const heroY = Math.round(hero.y);
    if (manhattan(state.x, state.y, heroX, heroY) <= ROAMER_CHASE_RADIUS) {
      state.roamTarget = { x: heroX, y: heroY };
      return;
    }
    const atRoam = manhattan(state.x, state.y, state.roamTarget.x, state.roamTarget.y) <= 1;
    if (atRoam || Math.random() < 0.08) {
      state.roamTarget = {
        x: 1 + Math.floor(Math.random() * (maze.cols - 2)),
        y: 1 + Math.floor(Math.random() * (maze.rows - 2)),
      };
    }
  }

  function update(dt, maze, hero, cipherGhost, level = 1) {
    const speed = SPEEDS.GHOST_TILES_PER_SEC + Math.min(
      SPEEDS.GHOST_MAX_BONUS,
      Math.max(0, level - 1) * SPEEDS.GHOST_LEVEL_STEP
    );
    let remaining = speed * dt;

    while (remaining > CENTER_EPSILON) {
      if (isAtTileCenter(state.x, state.y)) {
        state.x = Math.round(state.x);
        state.y = Math.round(state.y);

        const validDirs = maze.getValidDirections(state.x, state.y);
        if (validDirs.length === 0) {
          state.dir = null;
          break;
        }

        if (def.role === 'roamer') {
          refreshRoamTarget(maze, hero);
        }

        const target = state.vulnerable
          ? { x: Math.round(hero.x), y: Math.round(hero.y) }
          : computeTarget(def, maze, hero, cipherGhost, state.roamTarget);

        const nextDir = pickDirection(
          validDirs,
          state.dir,
          state.x,
          state.y,
          target,
          state.vulnerable,
          def.epsilon,
          maze
        );
        if (!hasDirection(validDirs, nextDir)) {
          state.dir = null;
          break;
        }

        state.dir = nextDir;
        const step = maze.getStepTarget(state.x, state.y, state.dir);
        if (step.wrapped) {
          state.x = step.x;
          state.y = step.y;
          continue;
        }

        const move = Math.min(remaining, 1);
        state.x += state.dir.dx * move;
        state.y += state.dir.dy * move;
        remaining -= move;
      } else {
        if (!state.dir) break;
        const { nextX, nextY } = getNextCenter(state.x, state.y, state.dir);
        const distToCenter = Math.abs(nextX - state.x) + Math.abs(nextY - state.y);
        const move = Math.min(remaining, distToCenter);

        state.x += state.dir.dx * move;
        state.y += state.dir.dy * move;
        remaining -= move;

        if (move >= distToCenter - CENTER_EPSILON) {
          state.x = nextX;
          state.y = nextY;
        }
      }
    }
  }

  return {
    id: def.id,
    name: def.name,
    role: def.role,
    color: def.color,
    get x() {
      return state.x;
    },
    get y() {
      return state.y;
    },
    get dir() {
      return state.dir;
    },
    get vulnerable() {
      return state.vulnerable;
    },
    setVulnerable,
    respawn,
    update,
  };
}

export function createGhostGang(ghostHub) {
  return SENTINEL_DEFS.map((def) => createGhost(def, ghostHub));
}
