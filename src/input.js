import { DIRECTIONS } from './maze.js';

const DIR_BY_NAME = Object.freeze(
  Object.fromEntries(DIRECTIONS.map((dir) => [dir.name, dir]))
);

const KEY_TO_DIR = Object.freeze({
  ArrowUp: DIR_BY_NAME.UP,
  ArrowDown: DIR_BY_NAME.DOWN,
  ArrowLeft: DIR_BY_NAME.LEFT,
  ArrowRight: DIR_BY_NAME.RIGHT,
  w: DIR_BY_NAME.UP,
  W: DIR_BY_NAME.UP,
  s: DIR_BY_NAME.DOWN,
  S: DIR_BY_NAME.DOWN,
  a: DIR_BY_NAME.LEFT,
  A: DIR_BY_NAME.LEFT,
  d: DIR_BY_NAME.RIGHT,
  D: DIR_BY_NAME.RIGHT,
});

const SWIPE_THRESHOLD_PX = 24;

export function createInput(
  target,
  { onTogglePause, onConfirmStart, onDirectionInput, isBlocked } = {}
) {
  let bufferedDir = null;
  let activeTouchId = null;
  let touchStartX = 0;
  let touchStartY = 0;
  let lastSwipeAtMs = 0;

  function onKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (typeof isBlocked === 'function' && isBlocked()) return;

    if (event.key === 'p' || event.key === 'P' || event.key === ' ') {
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

    const dir = KEY_TO_DIR[event.key];
    if (!dir) return;

    if (event.key.startsWith('Arrow')) event.preventDefault();
    bufferedDir = dir;
    if (typeof onDirectionInput === 'function') {
      onDirectionInput(dir);
    }
  }

  function onTouchStart(event) {
    if (typeof isBlocked === 'function' && isBlocked()) return;
    if (event.target?.closest?.('.hud, .modal-backdrop, button, input, select')) return;
    if (activeTouchId !== null || event.changedTouches.length === 0) return;
    const touch = event.changedTouches[0];
    activeTouchId = touch.identifier;
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }

  function onTouchMove(event) {
    if (activeTouchId === null) return;
    if (event.cancelable) event.preventDefault();
    for (const touch of event.changedTouches) {
      if (touch.identifier !== activeTouchId) continue;

      const dx = touch.clientX - touchStartX;
      const dy = touch.clientY - touchStartY;
      if (Math.hypot(dx, dy) < SWIPE_THRESHOLD_PX) return;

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

  window.addEventListener('keydown', onKeyDown);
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
    destroy: () => {
      window.removeEventListener('keydown', onKeyDown);
      if (target) {
        target.removeEventListener('touchstart', onTouchStart);
        target.removeEventListener('touchmove', onTouchMove);
        target.removeEventListener('touchend', onTouchEnd);
        target.removeEventListener('touchcancel', onTouchEnd);
      }
    },
  };
}
