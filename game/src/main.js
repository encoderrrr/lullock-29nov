// Boot and the one loop: input is read every frame, the ring advances in fixed 1/60 s
// steps, and the renderer paints what is there. The session moves between four screens:
// title, play, the breathing cue, and good night.
//
// ?seed=N fixes how the pieces are scattered. ?shot=start|dimmed|breath (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { PIECES, STEP } from './config.js';
import { breathTone, chime, createAudio, setQuiet, startAudio } from './audio.js';
import { ACTION_BEGIN, ACTION_RESTART, createInput } from './input.js';
import { createPuzzle, dragTurn, keyTurn, resetPuzzle, SCREEN_BREATH, SCREEN_NIGHT, SCREEN_PLAY, SCREEN_TITLE, stepPuzzle } from './puzzle.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createPuzzle(createRandom(seed));
const audio = createAudio();
const renderer = createRenderer(canvas);

// A small handle for automated checks: the live state, read-only from outside.
window.__lullock = state;

function readSize() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function runShot(name) {
  const scene = stageShot(name, state);
  state.screen = scene.screen;
  let painted = 0;
  function paint() {
    const size = readSize();
    renderer.draw(state, size.width, size.height);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, state, () => Math.min(window.innerWidth, window.innerHeight));
  let lastSettled = -1;
  let breathingAnnounced = false;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function begin() {
    if (state.screen !== SCREEN_TITLE) return;
    state.screen = SCREEN_PLAY;
    startAudio(audio);
    announce('Playing. Turn each piece until its star meets the golden mark.');
  }

  function restart() {
    resetPuzzle(state, createRandom(Math.floor(Math.random() * 4294967296)));
    lastSettled = -1;
    breathingAnnounced = false;
    setQuiet(audio, 0);
    announce('A fresh ring. Turn each piece until its star meets the golden mark.');
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions & ACTION_BEGIN) {
      begin();
      startAudio(audio);
    }
    if (actions & ACTION_RESTART) restart();

    if (state.screen === SCREEN_PLAY) {
      const drag = input.takeDrag();
      if (drag) dragTurn(state, drag.index, state.pieces[drag.index].angle, state.pieces[drag.index].angle + drag.delta);
      const direction = input.direction();
      if (direction !== 0) keyTurn(state, direction, STEP);
      while (accumulator >= STEP) {
        stepPuzzle(state, STEP);
        accumulator -= STEP;
      }
      if (state.lastSettled !== lastSettled) {
        lastSettled = state.lastSettled;
        chime(audio, lastSettled);
        setQuiet(audio, state.settledCount);
        const remaining = PIECES - state.settledCount;
        announce(remaining === 0 ? 'The ring is whole. Breathe with the circle.' : `${remaining} pieces still to settle.`);
      }
      if (state.screen === SCREEN_BREATH && !breathingAnnounced) {
        breathingAnnounced = true;
        breathTone(audio);
        announce('Breathe in slowly, and out. Three slow breaths.');
      }
    } else if (state.screen === SCREEN_BREATH || state.screen === SCREEN_NIGHT) {
      while (accumulator >= STEP) {
        stepPuzzle(state, STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    const size = readSize();
    renderer.draw(state, size.width, size.height);
  }

  announce('Lullock. A slow puzzle for winding down. Press any key or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
