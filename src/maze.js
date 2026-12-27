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
  STAR: 4,
  LIFE: 5,
  SLOWDOWN: 6,
});

export const DIRECTIONS = Object.freeze([
  Object.freeze({ name: 'UP', dx: 0, dy: -1 }),
  Object.freeze({ name: 'DOWN', dx: 0, dy: 1 }),
  Object.freeze({ name: 'LEFT', dx: -1, dy: 0 }),
  Object.freeze({ name: 'RIGHT', dx: 1, dy: 0 }),
]);

export function normalizeOddSize(value, fallback, maxSize = GRID.MAX_CUSTOM_SIZE) {
  const n = Number.isFinite(value) ? Math.floor(value) : fallback;
  const clamped = Math.max(GRID.MIN_CUSTOM_SIZE, Math.min(maxSize, n));
  return clamped % 2 === 1 ? clamped : Math.min(maxSize, clamped + 1);
}

function computeMazeLayout(cols, rows) {
  const centerX = Math.floor(cols / 2);
  const centerY = Math.floor(rows / 2);
  const hubBounds = {
    minX: centerX - 1,
    maxX: centerX + 1,
    minY: centerY - 1,
    maxY: centerY + 1,
    centerX,
    centerY,
  };

  const hubExits = centerX % 2 === 0
    ? [
        { x: hubBounds.minX, y: hubBounds.minY - 1 },
        { x: hubBounds.maxX, y: hubBounds.maxY + 1 },
        { x: hubBounds.minX - 1, y: hubBounds.maxY },
        { x: hubBounds.maxX + 1, y: hubBounds.minY },
      ]
    : [
        { x: centerX, y: hubBounds.minY - 1 },
        { x: centerX, y: hubBounds.maxY + 1 },
        { x: hubBounds.minX - 1, y: centerY },
        { x: hubBounds.maxX + 1, y: centerY },
      ];

  const heroX = centerX % 2 === 1 ? centerX : centerX - 1;
  const heroY = (rows - 4) % 2 === 1 ? rows - 4 : rows - 3;
  const warpX = centerX % 2 === 1 ? centerX : centerX - 1;
  const warpY = centerY % 2 === 1 ? centerY : centerY - 1;

  return {
    hubBounds,
    hubExits,
    heroSpawn: { x: heroX, y: heroY },
    warpX,
    warpY,
  };
}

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

function isInsideHub(x, y, hubBounds) {
  return (
    x >= hubBounds.minX &&
    x <= hubBounds.maxX &&
    y >= hubBounds.minY &&
    y <= hubBounds.maxY
  );
}

function createEmptyGrid(cols, rows, fillValue) {
  return Array.from({ length: rows }, () => Array(cols).fill(fillValue));
}

function carveSpanningTree(grid, cols, rows, rand, layout) {
  const { hubBounds, heroSpawn } = layout;
  const visited = createEmptyGrid(cols, rows, false);

  for (let y = hubBounds.minY; y <= hubBounds.maxY; y += 1) {
    for (let x = hubBounds.minX; x <= hubBounds.maxX; x += 1) {
      visited[y][x] = true;
    }
  }

  const stack = [{ x: heroSpawn.x, y: heroSpawn.y }];
  visited[heroSpawn.y][heroSpawn.x] = true;
  grid[heroSpawn.y][heroSpawn.x] = TILE.CORRIDOR;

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

function carveHubAndExits(grid, layout) {
  const { hubBounds, hubExits } = layout;
  for (let y = hubBounds.minY; y <= hubBounds.maxY; y += 1) {
    for (let x = hubBounds.minX; x <= hubBounds.maxX; x += 1) {
      grid[y][x] = TILE.HUB;
    }
  }
  for (const exit of hubExits) {
    grid[exit.y][exit.x] = TILE.CORRIDOR;
  }
}

function carveWarpTunnels(grid, cols, rows, layout) {
  const { warpX, warpY } = layout;
  grid[0][warpX] = TILE.CORRIDOR;
  grid[1][warpX] = TILE.CORRIDOR;
  grid[rows - 1][warpX] = TILE.CORRIDOR;
  grid[rows - 2][warpX] = TILE.CORRIDOR;

  grid[warpY][0] = TILE.CORRIDOR;
  grid[warpY][1] = TILE.CORRIDOR;
  grid[warpY][cols - 1] = TILE.CORRIDOR;
  grid[warpY][cols - 2] = TILE.CORRIDOR;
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

function braidMaze(grid, cols, rows, rand, hubBounds, level) {
  const extraLoopRate = Math.min(0.32, 0.12 + (level - 1) * 0.025);

  for (let y = 1; y < rows - 1; y += 2) {
    for (let x = 1; x < cols - 1; x += 2) {
      if (isInsideHub(x, y, hubBounds)) continue;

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
        if (isInsideHub(nx, ny, hubBounds) || grid[wy][wx] !== TILE.WALL) continue;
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

function getTargetPowerPillCount(rows) {
  const extra = Math.max(0, Math.floor((rows - GRID.ROWS) / (GRID.ROWS * 0.25)));
  return 4 + extra;
}

function placePowerPills(grid, pills, cols, rows, rand, layout, randomizePowerPills) {
  const { hubBounds, heroSpawn } = layout;
  const targetCount = getTargetPowerPillCount(rows);

  if (!randomizePowerPills) {
    const powerAnchors = [
      { x: 1, y: 1 },
      { x: cols - 2, y: 1 },
      { x: 1, y: rows - 2 },
      { x: cols - 2, y: rows - 2 },
    ];
    let placed = 0;
    for (const pos of powerAnchors) {
      if (grid[pos.y][pos.x] === TILE.CORRIDOR) {
        pills[pos.y][pos.x] = PILL.POWER;
        placed += 1;
      }
    }

    const extraNeeded = targetCount - placed;
    if (extraNeeded <= 0) return;

    const spanY = Math.max(1, rows - 4);
    for (let i = 1; i <= extraNeeded; i += 1) {
      const targetY = Math.max(2, Math.min(rows - 3, Math.round(2 + (spanY * i) / (extraNeeded + 1))));
      const preferLeft = i % 2 === 1;
      let best = null;
      let bestDist = Infinity;

      for (let y = 1; y < rows - 1; y += 1) {
        for (let x = 1; x < cols - 1; x += 1) {
          if (grid[y][x] !== TILE.CORRIDOR || pills[y][x] !== PILL.NONE) continue;
          if (x === heroSpawn.x && y === heroSpawn.y) continue;
          const edgeX = preferLeft ? 1 : cols - 2;
          const dist = Math.abs(y - targetY) * 2 + Math.abs(x - edgeX);
          if (dist < bestDist) {
            bestDist = dist;
            best = { x, y };
          }
        }
      }

      if (best) {
        pills[best.y][best.x] = PILL.POWER;
      }
    }
    return;
  }

  const quadrants = [[], [], [], []];
  const allEligible = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== TILE.CORRIDOR) continue;
      if (x === heroSpawn.x && y === heroSpawn.y) continue;
      const qi = (y < hubBounds.centerY ? 0 : 2) + (x < hubBounds.centerX ? 0 : 1);
      const pos = { x, y };
      quadrants[qi].push(pos);
      allEligible.push(pos);
    }
  }

  let placed = 0;
  for (const candidates of quadrants) {
    if (candidates.length === 0) continue;
    const pick = candidates[Math.floor(rand() * candidates.length)];
    pills[pick.y][pick.x] = PILL.POWER;
    placed += 1;
  }

  if (placed < targetCount) {
    shuffleInPlace(allEligible, rand);
    for (const pos of allEligible) {
      if (placed >= targetCount) break;
      if (pills[pos.y][pos.x] !== PILL.NONE) continue;
      pills[pos.y][pos.x] = PILL.POWER;
      placed += 1;
    }
  }
}

function placePills(grid, cols, rows, rand, layout, options = {}) {
  const { hubBounds, heroSpawn } = layout;
  const pills = createEmptyGrid(cols, rows, PILL.NONE);
  placePowerPills(grid, pills, cols, rows, rand, layout, Boolean(options.randomizePowerPills));

  const bonusCandidates = [];
  for (let y = 1; y < rows - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      if (grid[y][x] !== TILE.CORRIDOR || pills[y][x] !== PILL.NONE) continue;
      if (x === heroSpawn.x && y === heroSpawn.y) continue;
      const dist = Math.abs(x - hubBounds.centerX) + Math.abs(y - hubBounds.centerY);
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
      if (x === heroSpawn.x && y === heroSpawn.y) continue;
      pills[y][x] = PILL.STANDARD;
      standardCount += 1;
    }
  }

  return { pills, standardCount };
}

export function createMaze(level = 1, seed, options = {}) {
  const maxSize = Number.isFinite(options.maxSize) ? options.maxSize : GRID.MAX_CUSTOM_SIZE;
  const cols = normalizeOddSize(options.cols, GRID.COLS, maxSize);
  const rows = normalizeOddSize(options.rows, GRID.ROWS, maxSize);
  const layout = computeMazeLayout(cols, rows);
  const baseSeed = seed !== undefined
    ? seed >>> 0
    : ((Math.floor(Math.random() * 0xffffffff) ^ (level * 0x9e3779b9)) >>> 0);
  const rand = createRng(baseSeed);

  const grid = createEmptyGrid(cols, rows, TILE.WALL);
  carveSpanningTree(grid, cols, rows, rand, layout);
  carveHubAndExits(grid, layout);
  braidMaze(grid, cols, rows, rand, layout.hubBounds, level);
  carveWarpTunnels(grid, cols, rows, layout);

  const connected = isFullyConnected(grid, cols, rows, layout.heroSpawn);
  const { pills, standardCount } = placePills(grid, cols, rows, rand, layout, {
    randomizePowerPills: Boolean(options.randomizePowerPills),
  });
  let remainingStandardPills = standardCount;

  const warpTunnels = [
    { x: layout.warpX, y: 0, edge: 'TOP' },
    { x: layout.warpX, y: rows - 1, edge: 'BOTTOM' },
    { x: 0, y: layout.warpY, edge: 'LEFT' },
    { x: cols - 1, y: layout.warpY, edge: 'RIGHT' },
  ];

  function isWalkable(tileX, tileY) {
    if (!inBounds(tileX, tileY, cols, rows)) return false;
    return grid[tileY][tileX] !== TILE.WALL;
  }

  function getStepTarget(tileX, tileY, dir) {
    if (tileX === layout.warpX && tileY === 0 && dir.dy === -1) {
      return { x: layout.warpX, y: rows - 1, wrapped: true };
    }
    if (tileX === layout.warpX && tileY === rows - 1 && dir.dy === 1) {
      return { x: layout.warpX, y: 0, wrapped: true };
    }
    if (tileX === 0 && tileY === layout.warpY && dir.dx === -1) {
      return { x: cols - 1, y: layout.warpY, wrapped: true };
    }
    if (tileX === cols - 1 && tileY === layout.warpY && dir.dx === 1) {
      return { x: 0, y: layout.warpY, wrapped: true };
    }
    return { x: tileX + dir.dx, y: tileY + dir.dy, wrapped: false };
  }

  function getValidDirections(tileX, tileY) {
    if (!isWalkable(tileX, tileY)) return [];
    return DIRECTIONS.filter((dir) => {
      const next = getStepTarget(tileX, tileY, dir);
      return isWalkable(next.x, next.y);
    });
  }

  function consumePill(tileX, tileY) {
    if (!inBounds(tileX, tileY, cols, rows)) return PILL.NONE;
    const type = pills[tileY][tileX];
    if (type === PILL.NONE) return PILL.NONE;
    pills[tileY][tileX] = PILL.NONE;
    if (type === PILL.STANDARD) remainingStandardPills -= 1;
    return type;
  }

  function placeSpecialPill(type) {
    const candidates = [];
    for (let y = 1; y < rows - 1; y += 1) {
      for (let x = 1; x < cols - 1; x += 1) {
        if (grid[y][x] !== TILE.CORRIDOR || pills[y][x] !== PILL.NONE) continue;
        if (x === layout.heroSpawn.x && y === layout.heroSpawn.y) continue;
        candidates.push({ x, y });
      }
    }
    if (candidates.length === 0) return null;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    pills[pick.y][pick.x] = type;
    return pick;
  }

  function clearPillAt(tileX, tileY, expectedType) {
    if (!inBounds(tileX, tileY, cols, rows)) return;
    if (pills[tileY][tileX] === expectedType) {
      pills[tileY][tileX] = PILL.NONE;
    }
  }

  return {
    level,
    seed: baseSeed,
    cols,
    rows,
    grid,
    pills,
    warpTunnels,
    heroSpawn: { ...layout.heroSpawn },
    ghostHub: {
      x: layout.hubBounds.centerX,
      y: layout.hubBounds.centerY,
      minX: layout.hubBounds.minX,
      maxX: layout.hubBounds.maxX,
      minY: layout.hubBounds.minY,
      maxY: layout.hubBounds.maxY,
      exits: layout.hubExits.map((e) => ({ ...e })),
    },
    isFullyConnected: () => connected,
    isWalkable,
    getStepTarget,
    getValidDirections,
    consumePill,
    placeSpecialPill,
    clearPillAt,
    getRemainingStandardPills: () => remainingStandardPills,
  };
}
