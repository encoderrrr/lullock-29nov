// The ring itself: eight wooden pieces around a quiet moon. A piece is turned until its
// little star lines up with the faint guide mark on the rim; then it settles, softly, and
// stays. Nothing is timed, nothing is scored, nothing can be lost.
import { BREATH_COUNT, BREATH_IN_SECONDS, BREATH_OUT_SECONDS, PIECES, SETTLE_SECONDS, SNAP_DEGREES, STEP, TURN_SPEED } from './config.js';
import { randomRange } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

const FULL_CIRCLE = 360;
const WEDGE = FULL_CIRCLE / PIECES;
/** A piece counts as settled once its star is this close to its guide mark, in degrees. */
const SETTLE_TOLERANCE = SNAP_DEGREES;

function wrapDegrees(degrees) {
  let value = degrees % FULL_CIRCLE;
  if (value < 0) value += FULL_CIRCLE;
  return value;
}

/** The smallest signed turn from `from` to `to`, in degrees, between -180 and 180. */
export function turnTo(from, to) {
  let delta = wrapDegrees(to - from);
  if (delta > 180) delta -= FULL_CIRCLE;
  return delta;
}

export function createPuzzle(random) {
  const pieces = [];
  for (let index = 0; index < PIECES; index += 1) {
    // Each piece starts turned away from its slot by a good, unhurried amount.
    const offset = randomRange(random, 28, 148);
    const direction = random() < 0.5 ? -1 : 1;
    pieces.push({
      index,
      // The angle its star points at now.
      angle: wrapDegrees(index * WEDGE + direction * offset),
      // The angle its star must reach: the centre of its own wedge.
      target: index * WEDGE,
      settled: false,
      // -1 while turning, rising from 0 to 1 as the piece eases into its slot.
      settling: -1,
      // A soft glow that fades in once the piece is home.
      glow: 0,
    });
  }
  return {
    pieces,
    selected: 0,
    settledCount: 0,
    screen: SCREEN_TITLE,
    // Seconds spent in the breathing cue; 0 until the ring is whole.
    breathTime: 0,
    breathsDone: 0,
    // True once the last piece has settled and the cue has begun.
    breathing: false,
    // The most recent settle, for a gentle chime: the piece index, or -1.
    lastSettled: -1,
  };
}

/** How far the session has wound down: 0 at the first turn, 1 when the ring is whole. */
export function progressOf(state) {
  return state.settledCount / PIECES;
}

function settlePiece(state, piece) {
  piece.settled = true;
  piece.angle = piece.target;
  state.settledCount += 1;
  state.lastSettled = piece.index;
  if (state.settledCount === PIECES) {
    state.breathing = true;
    state.screen = SCREEN_BREATH;
    state.breathTime = 0;
    state.breathsDone = 0;
  }
}

/**
 * Turn one piece by `degrees` (positive turns it clockwise). A piece already settled, or
 * one still easing into its slot, does not move. Returns true when a piece settled.
 */
export function turnPiece(state, index, degrees) {
  const piece = state.pieces[index];
  if (!piece || piece.settled || piece.settling >= 0) return false;
  piece.angle = wrapDegrees(piece.angle + degrees);
  const off = Math.abs(turnTo(piece.angle, piece.target));
  if (off <= SETTLE_TOLERANCE) {
    // The easing starts from rest, so the last degrees home are always gentle.
    piece.settling = 0;
    return true;
  }
  return false;
}

/** Advance the world one fixed step: easing pieces home, counting slow breaths. */
export function stepPuzzle(state, dt) {
  for (const piece of state.pieces) {
    if (piece.settling >= 0 && !piece.settled) {
      piece.settling += dt;
      const t = Math.min(1, piece.settling / SETTLE_SECONDS);
      // Ease the last few degrees home so the settle never snaps.
      const remaining = turnTo(piece.angle, piece.target);
      piece.angle = wrapDegrees(piece.angle + remaining * Math.min(1, dt * 4));
      if (t >= 1) settlePiece(state, piece);
    }
    if (piece.settled && piece.glow < 1) piece.glow = Math.min(1, piece.glow + dt * 0.6);
  }
  if (state.breathing) {
    state.breathTime += dt;
    const breathLength = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    state.breathsDone = Math.floor(state.breathTime / breathLength);
    if (state.breathsDone >= BREATH_COUNT) state.screen = SCREEN_NIGHT;
  }
}

/** Which breath the cue is on (0-based), and whether it is the in-breath right now. */
export function breathPhase(state) {
  const breathLength = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
  const within = state.breathTime % breathLength;
  const breathingIn = within < BREATH_IN_SECONDS;
  const t = breathingIn ? within / BREATH_IN_SECONDS : (within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS;
  return { index: Math.min(state.breathsDone, BREATH_COUNT - 1), breathingIn, t };
}

/** Turn the selected piece with the arrow keys: slow, a little at a time. */
export function keyTurn(state, direction, dt) {
  return turnPiece(state, state.selected, direction * TURN_SPEED * dt);
}

/** Drag a piece: turning follows the pointer around the ring, never faster than a slow hand. */
export function dragTurn(state, index, fromAngle, toAngle) {
  const delta = turnTo(fromAngle, toAngle);
  const capped = Math.max(-TURN_SPEED * STEP * 3, Math.min(TURN_SPEED * STEP * 3, delta));
  return turnPiece(state, index, capped);
}

/** Start again: scatter the pieces anew and let the sky brighten back to dusk. */
export function resetPuzzle(state, random) {
  const fresh = createPuzzle(random);
  state.pieces = fresh.pieces;
  state.selected = 0;
  state.settledCount = 0;
  state.screen = SCREEN_PLAY;
  state.breathTime = 0;
  state.breathsDone = 0;
  state.breathing = false;
  state.lastSettled = -1;
}
