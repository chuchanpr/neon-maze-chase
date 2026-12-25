import { GRID } from './config.js';

export const TILE = Object.freeze({
  CORRIDOR: 0,
  WALL: 1,
  HUB: 2,
});

export const PILL = Object.freeze({
  NONE: 0,
  STANDARD: 1,
  POWER: 2,
  BONUS: 3,
});

export const DIRECTIONS = Object.freeze([
  Object.freeze({ name: 'UP', dx: 0, dy: -1 }),
  Object.freeze({ name: 'DOWN', dx: 0, dy: 1 }),
  Object.freeze({ name: 'LEFT', dx: -1, dy: 0 }),
  Object.freeze({ name: 'RIGHT', dx: 1, dy: 0 }),
]);

const HUB_BOUNDS = Object.freeze({
  minX: 9,
  maxX: 11,
  minY: 9,
  maxY: 11,
  centerX: 10,
  centerY: 10,
});

const HUB_EXITS = Object.freeze([
  Object.freeze({ x: 9, y: 8 }),
  Object.freeze({ x: 11, y: 12 }),
  Object.freeze({ x: 8, y: 11 }),
  Object.freeze({ x: 12, y: 9 }),
]);

const HERO_SPAWN = Object.freeze({ x: 9, y: 17 });

function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(items, rand) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

function inBounds(x, y, cols, rows) {
  return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x < cols && y >= 0 && y < rows;
}

function isInsideHub(x, y) {
  return (
    x >= HUB_BOUNDS.minX &&
    x <= HUB_BOUNDS.maxX &&
    y >= HUB_BOUNDS.minY &&
    y <= HUB_BOUNDS.maxY
  );
}

function createEmptyGrid(cols, rows, fillValue) {
  return Array.from({ length: rows }, () => Array(cols).fill(fillValue));
}

function carveSpanningTree(grid, cols, rows, rand) {
  const visited = createEmptyGrid(cols, rows, false);

  for (let y = HUB_BOUNDS.minY; y <= HUB_BOUNDS.maxY; y += 1) {
    for (let x = HUB_BOUNDS.minX; x <= HUB_BOUNDS.maxX; x += 1) {
      visited[y][x] = true;
    }
  }

  const stack = [{ x: HERO_SPAWN.x, y: HERO_SPAWN.y }];
  visited[HERO_SPAWN.y][HERO_SPAWN.x] = true;
  grid[HERO_SPAWN.y][HERO_SPAWN.x] = TILE.CORRIDOR;

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const dirs = shuffleInPlace([...DIRECTIONS], rand);
    let carved = false;

    for (const dir of dirs) {
      const nx = current.x + dir.dx * 2;
      const ny = current.y + dir.dy * 2;
      if (nx <= 0 || nx >= cols - 1 || ny <= 0 || ny >= rows - 1) continue;
      if (visited[ny][nx]) continue;

      grid[current.y + dir.dy][current.x + dir.dx] = TILE.CORRIDOR;
      grid[ny][nx] = TILE.CORRIDOR;
      visited[ny][nx] = true;
      stack.push({ x: nx, y: ny });
      carved = true;
      break;
    }

    if (!carved) stack.pop();
  }
}

function carveHubAndExits(grid) {
  for (let y = HUB_BOUNDS.minY; y <= HUB_BOUNDS.maxY; y += 1) {
    for (let x = HUB_BOUNDS.minX; x <= HUB_BOUNDS.maxX; x += 1) {
      grid[y][x] = TILE.HUB;
    }
  }
  for (const exit of HUB_EXITS) {
    grid[exit.y][exit.x] = TILE.CORRIDOR;
  }
}

function countWalkableNeighbors(grid, x, y, cols, rows) {
  let count = 0;
  for (const dir of DIRECTIONS) {
    const nx = x + dir.dx;
    const ny = y + dir.dy;
    if (inBounds(nx, ny, cols, rows) && grid[ny][nx] !== TILE.WALL) {
      count += 1;
    }
  }
  return count;
}

function braidMaze(grid, cols, rows, rand) {
  const extraLoopRate = 0.14;

  for (let y = 1; y < rows - 1; y += 2) {
    for (let x = 1; x < cols - 1; x += 2) {
      if (isInsideHub(x, y)) continue;

      const neighbors = countWalkableNeighbors(grid, x, y, cols, rows);
      const isDeadEnd = neighbors <= 1;
      if (!isDeadEnd && rand() >= extraLoopRate) continue;

      const candidates = [];
      for (const dir of DIRECTIONS) {
        const wx = x + dir.dx;
        const wy = y + dir.dy;
        const nx = x + dir.dx * 2;
        const ny = y + dir.dy * 2;
        if (nx <= 0 || nx >= cols - 1 || ny <= 0 || ny >= rows - 1) continue;
        if (isInsideHub(nx, ny) || grid[wy][wx] !== TILE.WALL) continue;
        candidates.push({ wx, wy });
      }

      if (candidates.length > 0) {
        const pick = candidates[Math.floor(rand() * candidates.length)];
        grid[pick.wy][pick.wx] = TILE.CORRIDOR;
      }
    }
  }
}

function isFullyConnected(grid, cols, rows, start) {
  const seen = createEmptyGrid(cols, rows, false);
  const queue = [start];
  seen[start.y][start.x] = true;
  let reached = 0;
  let totalWalkable = 0;

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      if (grid[y][x] !== TILE.WALL) totalWalkable += 1;
    }
  }

  for (let head = 0; head < queue.length; head += 1) {
    const cur = queue[head];
    reached += 1;
    for (const dir of DIRECTIONS) {
      const nx = cur.x + dir.dx;
      const ny = cur.y + dir.dy;
      if (!inBounds(nx, ny, cols, rows) || seen[ny][nx]) continue;
      if (grid[ny][nx] === TILE.WALL) continue;
      seen[ny][nx] = true;
      queue.push({ x: nx, y: ny });
    }
  }

  return reached === totalWalkable;
}

function placePills(grid, cols, rows, rand) {
  const pills = createEmptyGrid(cols, rows, PILL.NONE);

  const powerAnchors = [
    { x: 1, y: 1 },
    { x: cols - 2, y: 1 },
    { x: 1, y: rows - 2 },
    { x: cols - 2, y: rows - 2 },
  ];

  for (const pos of powerAnchors) {
    if (grid[pos.y][pos.x] === TILE.CORRIDOR) {
      pills[pos.y][pos.x] = PILL.POWER;
    }
  }

  const bonusCandidates = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== TILE.CORRIDOR || pills[y][x] !== PILL.NONE) continue;
      if (x === HERO_SPAWN.x && y === HERO_SPAWN.y) continue;
      const dist = Math.abs(x - HUB_BOUNDS.centerX) + Math.abs(y - HUB_BOUNDS.centerY);
      if (dist >= 4 && dist <= 7) {
        const deg = countWalkableNeighbors(grid, x, y, cols, rows);
        if (deg >= 2) bonusCandidates.push({ x, y, deg });
      }
    }
  }

  shuffleInPlace(bonusCandidates, rand);
  bonusCandidates.sort((a, b) => b.deg - a.deg);
  const bonusTargetCount = rand() < 0.5 ? 2 : 3;
  let placedBonus = 0;

  for (const pos of bonusCandidates) {
    if (placedBonus >= bonusTargetCount) break;
    pills[pos.y][pos.x] = PILL.BONUS;
    placedBonus += 1;
  }

  let standardCount = 0;
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== TILE.CORRIDOR || pills[y][x] !== PILL.NONE) continue;
      if (x === HERO_SPAWN.x && y === HERO_SPAWN.y) continue;
      pills[y][x] = PILL.STANDARD;
      standardCount += 1;
    }
  }

  return { pills, standardCount };
}

export function createMaze(level = 1, seed) {
  const cols = GRID.COLS;
  const rows = GRID.ROWS;
  const baseSeed = seed !== undefined
    ? seed >>> 0
    : ((Math.floor(Math.random() * 0xffffffff) ^ (level * 0x9e3779b9)) >>> 0);
  const rand = createRng(baseSeed);

  const grid = createEmptyGrid(cols, rows, TILE.WALL);
  carveSpanningTree(grid, cols, rows, rand);
  carveHubAndExits(grid);
  braidMaze(grid, cols, rows, rand);

  const connected = isFullyConnected(grid, cols, rows, HERO_SPAWN);
  const { pills, standardCount } = placePills(grid, cols, rows, rand);
  let remainingStandardPills = standardCount;

  function isWalkable(tileX, tileY) {
    if (!inBounds(tileX, tileY, cols, rows)) return false;
    return grid[tileY][tileX] !== TILE.WALL;
  }

  function getValidDirections(tileX, tileY) {
    if (!isWalkable(tileX, tileY)) return [];
    return DIRECTIONS.filter((dir) => isWalkable(tileX + dir.dx, tileY + dir.dy));
  }

  function consumePill(tileX, tileY) {
    if (!inBounds(tileX, tileY, cols, rows)) return PILL.NONE;
    const type = pills[tileY][tileX];
    if (type === PILL.NONE) return PILL.NONE;
    pills[tileY][tileX] = PILL.NONE;
    if (type === PILL.STANDARD) remainingStandardPills -= 1;
    return type;
  }

  return {
    level,
    seed: baseSeed,
    cols,
    rows,
    grid,
    pills,
    heroSpawn: { ...HERO_SPAWN },
    ghostHub: {
      x: HUB_BOUNDS.centerX,
      y: HUB_BOUNDS.centerY,
      minX: HUB_BOUNDS.minX,
      maxX: HUB_BOUNDS.maxX,
      minY: HUB_BOUNDS.minY,
      maxY: HUB_BOUNDS.maxY,
      exits: HUB_EXITS.map((e) => ({ ...e })),
    },
    isFullyConnected: () => connected,
    isWalkable,
    getValidDirections,
    consumePill,
    getRemainingStandardPills: () => remainingStandardPills,
  };
}
