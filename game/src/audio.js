// Lullock's sound: nothing recorded, everything synthesized. A low, slow pad hums
// underneath the session and fades as the ring comes together; each piece that settles
// answers with one soft chime from a slow pentatonic ladder. No sudden sounds, ever.
import { PIECES, VOLUME_END, VOLUME_START } from './config.js';

// A calm ladder to climb as the pieces settle: C major pentatonic, low and warm.
const CHIME_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

export function createAudio() {
  return {
    context: null,
    master: null,
    padGain: null,
    padOscillators: [],
    started: false,
    // The volume the pad is easing toward; the session sets it as pieces settle.
    targetVolume: VOLUME_START,
  };
}

/** Start the audio on the player's first gesture (browsers ask for one). */
export function startAudio(audio) {
  if (audio.started) return;
  let context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    context = new AudioContext();
  } catch {
    return;
  }
  audio.context = context;
  audio.master = context.createGain();
  audio.master.gain.value = 0;
  audio.master.connect(context.destination);

  // The pad: two low sines a few cents apart, through a soft lowpass, breathing slowly.
  audio.padGain = context.createGain();
  audio.padGain.gain.value = 0.5;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.4;
  audio.padGain.connect(filter);
  filter.connect(audio.master);
  // A very slow swell on the filter, so the pad breathes instead of sitting still.
  const swell = context.createOscillator();
  swell.type = 'sine';
  swell.frequency.value = 0.05;
  const swellGain = context.createGain();
  swellGain.gain.value = 120;
  swell.connect(swellGain);
  swellGain.connect(filter.frequency);
  swell.start();
  audio.padOscillators.push(swell);
  for (const frequency of [110.0, 164.81, 220.0]) {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.detune.value = (Math.random() - 0.5) * 6;
    const gain = context.createGain();
    gain.gain.value = frequency === 110.0 ? 0.16 : 0.07;
    oscillator.connect(gain);
    gain.connect(audio.padGain);
    oscillator.start();
    audio.padOscillators.push(oscillator);
  }
  // The pad swells in over four slow seconds, never jumping in.
  audio.master.gain.setTargetAtTime(audio.targetVolume, context.currentTime, 1.5);
  audio.started = true;
}

/** Ease the whole session quieter as the ring comes together. */
export function setQuiet(audio, settledCount) {
  const progress = settledCount / PIECES;
  audio.targetVolume = VOLUME_START + (VOLUME_END - VOLUME_START) * progress;
  if (audio.started && audio.context) {
    audio.master.gain.setTargetAtTime(audio.targetVolume, audio.context.currentTime, 1.2);
  }
}

/** One soft chime for the piece that just settled: a sine that blooms and fades. */
export function chime(audio, pieceIndex) {
  if (!audio.started || !audio.context) return;
  const context = audio.context;
  const frequency = CHIME_NOTES[pieceIndex % CHIME_NOTES.length];
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.22, now + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
  oscillator.connect(gain);
  gain.connect(audio.master);
  oscillator.start(now);
  oscillator.stop(now + 3.4);
}

/** A still softer tone when the breathing cue begins. */
export function breathTone(audio) {
  if (!audio.started || !audio.context) return;
  const context = audio.context;
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = 196.0;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 1.5);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 6);
  oscillator.connect(gain);
  gain.connect(audio.master);
  oscillator.start(now);
  oscillator.stop(now + 6.2);
}
