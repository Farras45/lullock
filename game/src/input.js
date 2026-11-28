// Keyboard and pointer input. Arrow keys turn the ring; dragging it in a circle turns it
// with the pointer; one-shot presses (begin, restart, mute) are queued as bit flags and
// taken once by the loop, so a press between two frames is never lost or counted twice.

import { FIELD } from './config.js';

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const BEGIN = new Set(['Space', 'Enter']);
const RESTART = new Set(['KeyR']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let left = false;
  let right = false;
  let actions = 0;
  /** The pointer angle of the last drag event, in degrees; null when not dragging. */
  let dragAngle = null;
  /** The ring turn the drag asked for since the last take, in degrees. */
  let dragTurn = 0;

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * FIELD.width;
    const y = ((event.clientY - rect.top) / rect.height) * FIELD.height;
    return (Math.atan2(y - FIELD.centreY, x - FIELD.centreX) * 180) / Math.PI;
  }

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (BEGIN.has(event.code)) {
      if (!event.repeat) actions |= ACTION_BEGIN;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (MUTE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_MUTE;
    } else return;
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    dragAngle = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    dragAngle = pointerAngle(event);
    actions |= ACTION_BEGIN;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (dragAngle === null) return;
    const angle = pointerAngle(event);
    let delta = angle - dragAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    dragTurn += delta;
    dragAngle = angle;
  });
  const endDrag = () => {
    dragAngle = null;
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  return {
    /** -1 for left, 1 for right, 0 for neither or both. */
    direction() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    /** The ring turn the drag asked for since the last call, in degrees, then cleared. */
    takeDragTurn() {
      const taken = dragTurn;
      dragTurn = 0;
      return taken;
    },
    /** Whether a finger or mouse is on the ring right now. */
    isDragging() {
      return dragAngle !== null;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
