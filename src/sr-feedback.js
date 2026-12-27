const DIR_LABELS = Object.freeze({
  UP: 'Up',
  DOWN: 'Down',
  LEFT: 'Left',
  RIGHT: 'Right',
});

const DIR_ORDER = Object.freeze(['UP', 'DOWN', 'LEFT', 'RIGHT']);

const CLOSE_THREAT_TILES = 3;
const NEAR_THREAT_TILES = 6;
const NAV_COOLDOWN_MS = 900;
const CLOSE_THREAT_COOLDOWN_MS = 2200;
const NEAR_THREAT_COOLDOWN_MS = 3000;
const VULN_COOLDOWN_MS = 2500;
const EVENT_GRACE_MS = 700;

export function formatDirectionsList(validDirs) {
  if (!Array.isArray(validDirs) || validDirs.length === 0) return 'None';
  const names = new Set(validDirs.map((dir) => dir.name));
  const ordered = DIR_ORDER.filter((name) => names.has(name)).map((name) => DIR_LABELS[name]);
  return ordered.length > 0 ? ordered.join(', ') : 'None';
}

function getWrappedDelta(from, to, size) {
  let delta = to - from;
  if (Math.abs(delta) > size / 2) {
    delta -= Math.sign(delta) * size;
  }
  return delta;
}

function getRelativeDirection(dx, dy) {
  if (dx === 0 && dy === 0) return 'here';
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'right' : 'left';
  }
  return dy > 0 ? 'down' : 'up';
}

function formatTileCount(dist) {
  return dist === 1 ? '1 tile' : `${dist} tiles`;
}

export function analyzeThreat(maze, hero, ghosts) {
  if (!maze || !hero || !Array.isArray(ghosts)) {
    return {
      tier: 'none',
      nearestThreat: null,
      threatDist: Infinity,
      threatDir: null,
      nearestVulnerable: null,
      vulnDist: Infinity,
      vulnDir: null,
    };
  }

  const hx = Math.round(hero.x);
  const hy = Math.round(hero.y);
  let nearestThreat = null;
  let threatDist = Infinity;
  let threatDir = null;
  let nearestVulnerable = null;
  let vulnDist = Infinity;
  let vulnDir = null;

  for (const ghost of ghosts) {
    if (ghost.mode !== 'active') continue;
    const gx = Math.round(ghost.x);
    const gy = Math.round(ghost.y);
    const dx = getWrappedDelta(hx, gx, maze.cols);
    const dy = getWrappedDelta(hy, gy, maze.rows);
    const dist = Math.abs(dx) + Math.abs(dy);

    if (ghost.vulnerable) {
      if (dist < vulnDist) {
        vulnDist = dist;
        nearestVulnerable = ghost;
        vulnDir = getRelativeDirection(dx, dy);
      }
    } else if (dist < threatDist) {
      threatDist = dist;
      nearestThreat = ghost;
      threatDir = getRelativeDirection(dx, dy);
    }
  }

  const tier =
    threatDist <= CLOSE_THREAT_TILES
      ? 'close'
      : threatDist <= NEAR_THREAT_TILES
        ? 'near'
        : 'none';

  return {
    tier,
    nearestThreat,
    threatDist,
    threatDir,
    nearestVulnerable,
    vulnDist,
    vulnDir,
  };
}

export function buildCanvasStatusText({
  statusLabel,
  level,
  score,
  lives,
  overdriveMs = 0,
  slowdownMs = 0,
  awaitingLevelStart = false,
  gameOver = false,
  maze = null,
  hero = null,
  ghosts = null,
}) {
  const parts = [`Status: ${statusLabel}. Level ${level}. Score ${score}. Lives ${lives}.`];
  if (overdriveMs > 0) parts.push('Overdrive active.');
  if (slowdownMs > 0) parts.push('Ghosts slowed.');
  if (awaitingLevelStart && !gameOver) {
    parts.push('Press a direction key or Enter to start.');
  }
  if (maze && hero && !gameOver) {
    const hx = Math.round(hero.x);
    const hy = Math.round(hero.y);
    const validDirs = maze.getValidDirections(hx, hy);
    parts.push(`Open: ${formatDirectionsList(validDirs)}.`);
    const threat = analyzeThreat(maze, hero, ghosts);
    if (threat.tier !== 'none' && threat.nearestThreat) {
      parts.push(
        `${threat.nearestThreat.name} ${formatTileCount(threat.threatDist)} ${threat.threatDir}.`
      );
    }
  }
  return parts.join(' ');
}

export function createScreenReaderFeedback() {
  let lastTileX = null;
  let lastTileY = null;
  let wasMoving = false;
  let lastNavAnnounceMs = -Infinity;
  let lastDangerTier = 'none';
  let lastThreatDir = null;
  let lastThreatAnnounceMs = -Infinity;
  let lastVulnAnnounceMs = -Infinity;
  let lastEventAnnounceMs = -Infinity;

  function reset(hero = null, { preserveEventGrace = false } = {}) {
    lastTileX = hero ? Math.round(hero.x) : null;
    lastTileY = hero ? Math.round(hero.y) : null;
    wasMoving = false;
    lastNavAnnounceMs = -Infinity;
    lastDangerTier = 'none';
    lastThreatDir = null;
    lastThreatAnnounceMs = -Infinity;
    lastVulnAnnounceMs = -Infinity;
    if (!preserveEventGrace) {
      lastEventAnnounceMs = -Infinity;
    }
  }

  function noteEventAnnounced(nowMs) {
    lastEventAnnounceMs = nowMs;
  }

  function evaluateGameplayCue({ nowMs, enabled, maze, hero, ghosts, overdriveMs = 0 }) {
    if (!enabled || !maze || !hero) return null;

    const hx = Math.round(hero.x);
    const hy = Math.round(hero.y);
    const validDirs = maze.getValidDirections(hx, hy);
    const threat = analyzeThreat(maze, hero, ghosts);

    const tileChanged = hx !== lastTileX || hy !== lastTileY;
    const justStopped = wasMoving && !hero.isMoving;
    wasMoving = Boolean(hero.isMoving);
    if (tileChanged) {
      lastTileX = hx;
      lastTileY = hy;
    }

    if (threat.tier === 'close' && threat.nearestThreat) {
      const escalated = lastDangerTier !== 'close';
      const dirShifted =
        threat.threatDir !== lastThreatDir &&
        nowMs - lastThreatAnnounceMs >= CLOSE_THREAT_COOLDOWN_MS;
      const cooledDown = nowMs - lastThreatAnnounceMs >= CLOSE_THREAT_COOLDOWN_MS * 1.5;

      if (escalated || dirShifted || cooledDown) {
        lastDangerTier = 'close';
        lastThreatDir = threat.threatDir;
        lastThreatAnnounceMs = nowMs;
        return `Danger: ${threat.nearestThreat.name} ${formatTileCount(threat.threatDist)} ${threat.threatDir}.`;
      }
    } else if (threat.tier === 'near' && threat.nearestThreat) {
      if (lastDangerTier === 'none' && nowMs - lastThreatAnnounceMs >= NEAR_THREAT_COOLDOWN_MS) {
        lastDangerTier = 'near';
        lastThreatDir = threat.threatDir;
        lastThreatAnnounceMs = nowMs;
        return `Caution: ${threat.nearestThreat.name} ${formatTileCount(threat.threatDist)} ${threat.threatDir}.`;
      }
      lastDangerTier = 'near';
      lastThreatDir = threat.threatDir;
    } else {
      lastDangerTier = 'none';
      lastThreatDir = null;
    }

    if (nowMs - lastEventAnnounceMs < EVENT_GRACE_MS) {
      return null;
    }

    if (
      overdriveMs > 0 &&
      threat.nearestVulnerable &&
      threat.vulnDist <= CLOSE_THREAT_TILES &&
      nowMs - lastVulnAnnounceMs >= VULN_COOLDOWN_MS
    ) {
      lastVulnAnnounceMs = nowMs;
      return `Vulnerable ${threat.nearestVulnerable.name} ${formatTileCount(threat.vulnDist)} ${threat.vulnDir}.`;
    }

    if (justStopped) {
      lastNavAnnounceMs = nowMs;
      return `Blocked. Open: ${formatDirectionsList(validDirs)}.`;
    }

    if (tileChanged && validDirs.length >= 3 && nowMs - lastNavAnnounceMs >= NAV_COOLDOWN_MS) {
      lastNavAnnounceMs = nowMs;
      return `Intersection: ${formatDirectionsList(validDirs)}.`;
    }

    return null;
  }

  return {
    reset,
    noteEventAnnounced,
    evaluateGameplayCue,
  };
}
