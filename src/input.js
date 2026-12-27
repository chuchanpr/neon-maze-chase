import { DEFAULT_KEYBINDS, SWIPE_SENSITIVITY_PX } from './config.js';
import { DIRECTIONS } from './maze.js';

const DIR_BY_NAME = Object.freeze(
  Object.fromEntries(DIRECTIONS.map((dir) => [dir.name, dir]))
);

const SECONDARY_DIR_KEYS = Object.freeze({
  w: DIR_BY_NAME.UP,
  s: DIR_BY_NAME.DOWN,
  a: DIR_BY_NAME.LEFT,
  d: DIR_BY_NAME.RIGHT,
});

const GAMEPAD_AXIS_DEADZONE = 0.4;

const RANGE_OWNED_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown',
  'Enter',
  ' ',
]);

const TAB_OWNED_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter', ' ']);

export function shouldYieldKeyToFocusedControl(target, key) {
  if (!target || typeof target.closest !== 'function') return false;
  if (target.isContentEditable) return true;
  if (target.closest('textarea, select')) return true;

  const input = target.closest('input');
  if (input) {
    return input.type === 'range' ? RANGE_OWNED_KEYS.has(key) : true;
  }

  if (target.closest('[role="tab"]')) return TAB_OWNED_KEYS.has(key);
  if (target.closest('button, a[href], summary, [role="button"], [role="switch"]')) {
    return key === 'Enter' || key === ' ';
  }

  return false;
}

function normalizeKey(key) {
  if (!key) return '';
  return key.length === 1 ? key.toLowerCase() : key;
}

export function createInput(
  target,
  {
    onTogglePause,
    onConfirmStart,
    onRestart,
    onDirectionInput,
    onGamepadChange,
    isBlocked,
    keybinds: initialKeybinds,
    touchMode: initialTouchMode = 'swipe',
    swipeSensitivity: initialSwipeSensitivity = 'normal',
    gamepadVibration: initialVibration = true,
  } = {}
) {
  let bufferedDir = null;
  let activeTouchId = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let lastSwipeAtMs = 0;
  let keybinds = { ...DEFAULT_KEYBINDS, ...initialKeybinds };
  let touchMode = initialTouchMode;
  let swipeThresholdPx = SWIPE_SENSITIVITY_PX[initialSwipeSensitivity] ?? SWIPE_SENSITIVITY_PX.normal;
  let gamepadVibration = Boolean(initialVibration);
  let activeGamepadIndex = null;
  let lastPadDirName = null;
  let lastPadConfirm = false;
  let lastPadPause = false;
  let lastPadRestart = false;

  function resolveDirectionKey(rawKey) {
    const norm = normalizeKey(rawKey);
    if (norm === normalizeKey(keybinds.up)) return DIR_BY_NAME.UP;
    if (norm === normalizeKey(keybinds.down)) return DIR_BY_NAME.DOWN;
    if (norm === normalizeKey(keybinds.left)) return DIR_BY_NAME.LEFT;
    if (norm === normalizeKey(keybinds.right)) return DIR_BY_NAME.RIGHT;

    // Keep WASD as secondary fallback unless explicitly bound to another action
    const boundValues = new Set(Object.values(keybinds).map(normalizeKey));
    if (!boundValues.has(norm) && SECONDARY_DIR_KEYS[norm]) {
      return SECONDARY_DIR_KEYS[norm];
    }
    return null;
  }

  function isPauseKey(rawKey) {
    const norm = normalizeKey(rawKey);
    if (norm === normalizeKey(keybinds.pause)) return true;
    const boundValues = new Set(Object.values(keybinds).map(normalizeKey));
    return rawKey === ' ' && !boundValues.has(' ');
  }

  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (shouldYieldKeyToFocusedControl(event.target, event.key)) return;
    if (typeof isBlocked === 'function' && isBlocked()) return;

    if (isPauseKey(event.key)) {
      if (event.key === ' ') event.preventDefault();
      if (!event.repeat && typeof onTogglePause === 'function') {
        onTogglePause();
      }
      return;
    }

    if (event.key === 'Enter') {
      if (!event.repeat && typeof onConfirmStart === 'function') {
        onConfirmStart();
      }
      return;
    }

    const dir = resolveDirectionKey(event.key);
    if (!dir) return;

    if (event.key.startsWith('Arrow')) event.preventDefault();
    bufferedDir = dir;
    if (typeof onDirectionInput === 'function') {
      onDirectionInput(dir);
    }
  }

  function triggerDirection(dirName) {
    const dir = DIR_BY_NAME[dirName];
    if (!dir) return;
    if (typeof isBlocked === 'function' && isBlocked()) return;
    bufferedDir = dir;
    if (typeof onDirectionInput === 'function') {
      onDirectionInput(dir);
    }
  }

  function onTouchStart(event) {
    if (touchMode === 'dpad') return;
    if (typeof isBlocked === 'function' && isBlocked()) return;
    if (event.target?.closest?.('.hud, .modal-backdrop, .touch-dpad, button, input, select')) return;
    if (activeTouchId !== null || event.changedTouches.length === 0) return;
    const touch = event.changedTouches[0];
    activeTouchId = touch.identifier;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }

  function onTouchMove(event) {
    if (touchMode === 'dpad' || activeTouchId === null) return;
    if (event.cancelable) event.preventDefault();
    for (const touch of event.changedTouches) {
      if (touch.identifier !== activeTouchId) continue;

      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      if (Math.hypot(dx, dy) < swipeThresholdPx) return;

      if (Math.abs(dx) >= Math.abs(dy)) {
        bufferedDir = dx > 0 ? DIR_BY_NAME.RIGHT : DIR_BY_NAME.LEFT;
      } else {
        bufferedDir = dy > 0 ? DIR_BY_NAME.DOWN : DIR_BY_NAME.UP;
      }

      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      lastSwipeAtMs = Date.now();
      if (typeof onDirectionInput === 'function') {
        onDirectionInput(bufferedDir);
      }
      return;
    }
  }

  function onTouchEnd(event) {
    if (activeTouchId === null) return;
    for (const touch of event.changedTouches) {
      if (touch.identifier === activeTouchId) {
        activeTouchId = null;
        return;
      }
    }
  }

  function resetGamepadEdgeState() {
    lastPadDirName = null;
    lastPadConfirm = false;
    lastPadPause = false;
    lastPadRestart = false;
  }

  function getActiveGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
    let pads;
    try {
      pads = navigator.getGamepads();
    } catch {
      return null;
    }
    if (!pads) return null;
    if (activeGamepadIndex !== null && pads[activeGamepadIndex]?.connected) {
      return pads[activeGamepadIndex];
    }
    for (const pad of pads) {
      if (pad && pad.connected) {
        if (activeGamepadIndex !== pad.index) {
          activeGamepadIndex = pad.index;
          resetGamepadEdgeState();
        }
        return pad;
      }
    }
    if (activeGamepadIndex !== null) {
      activeGamepadIndex = null;
      resetGamepadEdgeState();
    }
    return null;
  }

  function onGamepadConnected(event) {
    const pad = event?.gamepad;
    if (!pad) return;
    if (activeGamepadIndex === null) {
      activeGamepadIndex = pad.index;
      resetGamepadEdgeState();
    }
    onGamepadChange?.({ connected: true, id: pad.id });
  }

  function onGamepadDisconnected(event) {
    const pad = event?.gamepad;
    if (!pad) return;
    if (activeGamepadIndex === pad.index) {
      activeGamepadIndex = null;
      resetGamepadEdgeState();
    }
    onGamepadChange?.({ connected: false, id: pad.id });
  }

  function pollGamepad() {
    if (typeof isBlocked === 'function' && isBlocked()) return;
    const pad = getActiveGamepad();
    if (!pad) {
      resetGamepadEdgeState();
      return;
    }

    const buttons = pad.buttons ?? [];
    const axes = pad.axes ?? [];
    const pausePressed = Boolean(buttons[9]?.pressed);
    const confirmPressed = Boolean(buttons[0]?.pressed);
    const restartPressed = Boolean(buttons[3]?.pressed);

    if (pausePressed && !lastPadPause && typeof onTogglePause === 'function') {
      onTogglePause();
    }
    if (confirmPressed && !lastPadConfirm && typeof onConfirmStart === 'function') {
      onConfirmStart();
    }
    if (restartPressed && !lastPadRestart && typeof onRestart === 'function') {
      onRestart();
    }
    lastPadPause = pausePressed;
    lastPadConfirm = confirmPressed;
    lastPadRestart = restartPressed;

    let nextDirName = null;
    if (buttons[12]?.pressed) nextDirName = 'UP';
    else if (buttons[13]?.pressed) nextDirName = 'DOWN';
    else if (buttons[14]?.pressed) nextDirName = 'LEFT';
    else if (buttons[15]?.pressed) nextDirName = 'RIGHT';
    else {
      const ax = axes[0] ?? 0;
      const ay = axes[1] ?? 0;
      if (Math.abs(ax) > GAMEPAD_AXIS_DEADZONE || Math.abs(ay) > GAMEPAD_AXIS_DEADZONE) {
        if (Math.abs(ax) >= Math.abs(ay)) {
          nextDirName = ax > 0 ? 'RIGHT' : 'LEFT';
        } else {
          nextDirName = ay > 0 ? 'DOWN' : 'UP';
        }
      }
    }

    if (nextDirName && nextDirName !== lastPadDirName) {
      triggerDirection(nextDirName);
    }
    lastPadDirName = nextDirName;
  }

  function rumble(durationMs = 120, weakMagnitude = 0.4, strongMagnitude = 0.25) {
    if (!gamepadVibration) return;
    const pad = getActiveGamepad();
    if (!pad?.vibrationActuator?.playEffect) return;
    pad.vibrationActuator
      .playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude,
        strongMagnitude,
      })
      .catch(() => {});
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('gamepadconnected', onGamepadConnected);
  window.addEventListener('gamepaddisconnected', onGamepadDisconnected);
  if (target) {
    target.addEventListener('touchstart', onTouchStart, { passive: true });
    target.addEventListener('touchmove', onTouchMove, { passive: false });
    target.addEventListener('touchend', onTouchEnd, { passive: true });
    target.addEventListener('touchcancel', onTouchEnd, { passive: true });
  }

  return {
    getBufferedDirection: () => bufferedDir,
    clearBuffer: () => {
      bufferedDir = null;
    },
    wasRecentSwipe: (windowMs = 350) => Date.now() - lastSwipeAtMs < windowMs,
    triggerDirection,
    pollGamepad,
    rumble,
    getConnectedGamepadName: () => getActiveGamepad()?.id ?? null,
    setKeybinds: (next) => {
      keybinds = { ...DEFAULT_KEYBINDS, ...next };
    },
    setTouchMode: (mode) => {
      touchMode = mode;
      activeTouchId = null;
    },
    setSwipeSensitivity: (level) => {
      swipeThresholdPx = SWIPE_SENSITIVITY_PX[level] ?? SWIPE_SENSITIVITY_PX.normal;
    },
    setGamepadVibration: (enabled) => {
      gamepadVibration = Boolean(enabled);
    },
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('gamepadconnected', onGamepadConnected);
      window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
      if (target) {
        target.removeEventListener('touchstart', onTouchStart);
        target.removeEventListener('touchmove', onTouchMove);
        target.removeEventListener('touchend', onTouchEnd);
        target.removeEventListener('touchcancel', onTouchEnd);
      }
    },
  };
}
