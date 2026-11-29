// The screenshot scenes behind ?shot=start|dimmed|breath. Each one plays the real rules
// forward from a fresh ring, so the frame is what a real session looks like at that point
// and the same seed always gives the same frame.
import { PIECES, STEP } from './config.js';
import { dragTurn, SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE, stepPuzzle, turnTo } from './puzzle.js';

const START_SECONDS = 3;

/** Turn one piece home, a little at a time, the way a slow hand would. */
function settleOne(state, index) {
  const piece = state.pieces[index];
  let guard = 0;
  while (!piece.settled && guard < 4000) {
    guard += 1;
    const delta = turnTo(piece.angle, piece.target);
    const step = Math.max(-2, Math.min(2, delta));
    dragTurn(state, index, piece.angle, piece.angle + step);
    stepPuzzle(state, STEP);
  }
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * start: the title over a fresh ring at dusk. dimmed: six pieces settled, night falling.
 * breath: the ring whole, mid-way through the first slow breath.
 */
export function stageShot(name, state) {
  if (name === 'breath') {
    for (let index = 0; index < PIECES; index += 1) settleOne(state, index);
    for (let step = 0; step < 3 / STEP; step += 1) stepPuzzle(state, STEP);
    return { screen: SCREEN_BREATH };
  }
  if (name === 'dimmed') {
    state.screen = SCREEN_PLAY;
    const order = [0, 2, 4, 1, 5, 3];
    for (const index of order) settleOne(state, index);
    for (let step = 0; step < 2 / STEP; step += 1) stepPuzzle(state, STEP);
    return { screen: SCREEN_PLAY };
  }
  for (let step = 0; step < START_SECONDS / STEP; step += 1) stepPuzzle(state, STEP);
  return { screen: SCREEN_TITLE };
}
