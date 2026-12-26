import { SCORING, SPEEDS } from '../config.js';
import { DIRECTIONS, PILL } from '../maze.js';

const CENTER_EPSILON = 1e-6;
const DEFAULT_FACING = DIRECTIONS.find((dir) => dir.name === 'RIGHT');

const PILL_SCORES = Object.freeze({
  [PILL.STANDARD]: SCORING.STANDARD_PILL,
  [PILL.POWER]: SCORING.POWER_PILL,
  [PILL.BONUS]: SCORING.BONUS_PILL,
  [PILL.STAR]: SCORING.STAR_PILL,
  [PILL.SLOWDOWN]: SCORING.SLOWDOWN_PILL,
});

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

export function createHero(spawn) {
  const state = {
    x: spawn.x,
    y: spawn.y,
    dir: null,
    facingDir: DEFAULT_FACING,
    isMoving: false,
  };

  function collectPill(maze, tileX, tileY, result) {
    const pill = maze.consumePill(tileX, tileY);
    if (pill === PILL.NONE) return;

    result.consumedPill = pill;
    result.scoreDelta += PILL_SCORES[pill] ?? 0;
    if (pill === PILL.POWER) {
      result.activatedOverdrive = true;
    } else if (pill === PILL.LIFE) {
      result.extraLife = true;
    } else if (pill === PILL.SLOWDOWN) {
      result.activatedSlowdown = true;
    }
  }

  function reset(newSpawn) {
    state.x = newSpawn.x;
    state.y = newSpawn.y;
    state.dir = null;
    state.facingDir = DEFAULT_FACING;
    state.isMoving = false;
  }

  function update(dt, maze, bufferedDir) {
    const result = {
      scoreDelta: 0,
      activatedOverdrive: false,
      activatedSlowdown: false,
      extraLife: false,
      consumedPill: PILL.NONE,
      consumedBuffer: false,
    };

    let activeBuffer = bufferedDir;
    let remaining = SPEEDS.HERO_TILES_PER_SEC * dt;
    let moved = false;

    while (remaining > CENTER_EPSILON) {
      if (isAtTileCenter(state.x, state.y)) {
        state.x = Math.round(state.x);
        state.y = Math.round(state.y);
        collectPill(maze, state.x, state.y, result);

        const validDirs = maze.getValidDirections(state.x, state.y);
        if (activeBuffer && hasDirection(validDirs, activeBuffer)) {
          state.dir = activeBuffer;
          state.facingDir = activeBuffer;
          activeBuffer = null;
          result.consumedBuffer = true;
        }

        if (!hasDirection(validDirs, state.dir)) {
          state.dir = null;
          break;
        }

        const step = maze.getStepTarget(state.x, state.y, state.dir);
        if (step.wrapped) {
          state.x = step.x;
          state.y = step.y;
          moved = true;
          continue;
        }

        const move = Math.min(remaining, 1);
        state.x += state.dir.dx * move;
        state.y += state.dir.dy * move;
        remaining -= move;
        if (move > CENTER_EPSILON) moved = true;
      } else {
        if (isOppositeDirection(state.dir, activeBuffer)) {
          state.dir = activeBuffer;
          state.facingDir = activeBuffer;
          activeBuffer = null;
          result.consumedBuffer = true;
        }

        const { nextX, nextY } = getNextCenter(state.x, state.y, state.dir);
        const distToCenter = Math.abs(nextX - state.x) + Math.abs(nextY - state.y);
        const move = Math.min(remaining, distToCenter);

        state.x += state.dir.dx * move;
        state.y += state.dir.dy * move;
        remaining -= move;
        if (move > CENTER_EPSILON) moved = true;

        if (move >= distToCenter - CENTER_EPSILON) {
          state.x = nextX;
          state.y = nextY;
        }
      }
    }

    state.isMoving = moved;

    if (isAtTileCenter(state.x, state.y)) {
      state.x = Math.round(state.x);
      state.y = Math.round(state.y);
      collectPill(maze, state.x, state.y, result);
    }

    return result;
  }

  return {
    get x() {
      return state.x;
    },
    get y() {
      return state.y;
    },
    get dir() {
      return state.dir;
    },
    get facingDir() {
      return state.facingDir;
    },
    get isMoving() {
      return state.isMoving;
    },
    reset,
    update,
  };
}
