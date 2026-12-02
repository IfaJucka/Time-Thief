import { useEffect, useRef, type RefObject } from 'react';

export interface PlayerInputState {
  forward: number;
  right: number;
}

const FORWARD_CODES = new Set(['KeyW', 'ArrowUp']);
const BACKWARD_CODES = new Set(['KeyS', 'ArrowDown']);
const LEFT_CODES = new Set(['KeyA', 'ArrowLeft']);
const RIGHT_CODES = new Set(['KeyD', 'ArrowRight']);

function isEditableElementFocused(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }
  const active = document.activeElement;
  if (!active) {
    return false;
  }
  const tagName = active.tagName;
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return active instanceof HTMLElement && active.isContentEditable;
}

function recomputeAxes(
  pressed: ReadonlySet<string>,
  out: PlayerInputState,
): void {
  let forward = 0;
  let right = 0;

  for (const code of pressed) {
    if (FORWARD_CODES.has(code)) forward += 1;
    if (BACKWARD_CODES.has(code)) forward -= 1;
    if (RIGHT_CODES.has(code)) right += 1;
    if (LEFT_CODES.has(code)) right -= 1;
  }

  out.forward = Math.max(-1, Math.min(1, forward));
  out.right = Math.max(-1, Math.min(1, right));
}

/**
 * Tracks WASD + Arrow keys in a ref without React re-renders.
 * Ignores input when focus is inside form controls and clears keys on blur/visibilitychange.
 */
export function usePlayerInput(): RefObject<PlayerInputState> {
  const axesRef = useRef<PlayerInputState>({ forward: 0, right: 0 });
  const pressedKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const pressed = pressedKeysRef.current;

    const clearKeys = () => {
      if (pressed.size === 0) {
        return;
      }
      pressed.clear();
      axesRef.current.forward = 0;
      axesRef.current.right = 0;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElementFocused()) {
        clearKeys();
        return;
      }
      const { code } = event;
      if (
        !FORWARD_CODES.has(code) &&
        !BACKWARD_CODES.has(code) &&
        !LEFT_CODES.has(code) &&
        !RIGHT_CODES.has(code)
      ) {
        return;
      }
      if (!pressed.has(code)) {
        pressed.add(code);
        recomputeAxes(pressed, axesRef.current);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (pressed.delete(event.code)) {
        recomputeAxes(pressed, axesRef.current);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearKeys();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearKeys();
    };
  }, []);

  return axesRef;
}
