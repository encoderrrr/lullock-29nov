// Keyboard and mouse, both slow: drag a piece around the ring, or click one to choose it
// and turn it with the arrow keys. No key ever hurries anything.
import { PIECES, RING_CY, RING_INNER, RING_OUTER } from './config.js';
import { turnTo } from './puzzle.js';

export const ACTION_BEGIN = 1;
export const ACTION_RESTART = 2;

const FULL_CIRCLE = Math.PI * 2;

/** The angle, in degrees, of a point on the canvas seen from the ring's centre. */
export function pointerAngle(x, y, cx, cy) {
  const angle = (Math.atan2(y - cy, x - cx) * 180) / Math.PI + 90;
  return ((angle % 360) + 360) % 360;
}

export function createInput(canvas, state, sizeOf) {
  const input = {
    keys: new Set(),
    actions: 0,
    // The piece being dragged, and the pointer angle when the drag began.
    dragging: -1,
    lastPointerAngle: 0,
    // The direction the arrow keys are turning the chosen piece this frame.
    keyDirection: 0,
  };

  function ringGeometry() {
    const rect = canvas.getBoundingClientRect();
    const size = sizeOf();
    return { cx: rect.width / 2, cy: rect.height * RING_CY, inner: size * RING_INNER, outer: size * RING_OUTER, rect };
  }

  /** Which piece, if any, sits under this point on the ring. */
  function pieceAt(x, y) {
    const { cx, cy, inner, outer } = ringGeometry();
    const dx = x - cx;
    const dy = y - cy;
    const radius = Math.hypot(dx, dy);
    if (radius < inner - 8 || radius > outer + 14) return -1;
    const angle = pointerAngle(x, y, cx, cy);
    // Turned wedges overlap, so check topmost first: the last drawn piece is on top.
    // A star is the surest handle, so a point near one picks its piece before a wedge.
    for (let index = PIECES - 1; index >= 0; index -= 1) {
      const piece = state.pieces[index];
      const starAngle = ((piece.angle + 360 / PIECES / 2) % 360 + 360) % 360;
      let gap = Math.abs(angle - starAngle);
      if (gap > 180) gap = 360 - gap;
      if (gap <= 7) return piece.index;
    }
    for (let index = PIECES - 1; index >= 0; index -= 1) {
      const piece = state.pieces[index];
      const start = ((piece.angle % 360) + 360) % 360;
      let offset = (angle - start + 360) % 360;
      if (offset < 360 / PIECES) return piece.index;
    }
    return -1;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const { cx, cy } = ringGeometry();
    const hit = pieceAt(x, y);
    if (hit >= 0) {
      state.selected = hit;
      input.dragging = hit;
      input.lastPointerAngle = pointerAngle(x, y, cx, cy);
      canvas.setPointerCapture(event.pointerId);
    }
    input.actions |= ACTION_BEGIN;
  });

  canvas.addEventListener('pointermove', (event) => {
    if (input.dragging < 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const { cx, cy } = ringGeometry();
    const angle = pointerAngle(x, y, cx, cy);
    const delta = turnTo(input.lastPointerAngle, angle);
    input.lastPointerAngle = angle;
    input.pendingDrag = { index: input.dragging, delta };
  });

  function endDrag() {
    input.dragging = -1;
    input.pendingDrag = null;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      input.keys.add(event.key);
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      input.actions |= ACTION_BEGIN;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      input.actions |= ACTION_RESTART;
    } else if (event.key === 'Tab') {
      state.selected = (state.selected + 1) % PIECES;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key);
  });

  /** The drag delta waiting to be applied this frame, or null. */
  input.takeDrag = function takeDrag() {
    const drag = input.pendingDrag ?? null;
    input.pendingDrag = null;
    return drag;
  };

  /** -1, 0 or 1: which way the arrow keys are turning the chosen piece. */
  input.direction = function direction() {
    if (input.keys.has('ArrowLeft')) return -1;
    if (input.keys.has('ArrowRight')) return 1;
    return 0;
  };

  input.takeActions = function takeActions() {
    const actions = input.actions;
    input.actions = 0;
    return actions;
  };

  return input;
}
