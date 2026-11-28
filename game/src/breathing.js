// The closing breathing cue, with no drawing and no browser in it: after the last star
// settles, the constellation glows for a short while, then three slow breaths — in, out, in,
// out — pace the end of the session. The cue is a state machine the loop steps; the renderer
// reads its phase and progress to draw the breathing circle and the words.

import { BREATH } from './config.js';

export const BREATH_GLOW = 0;
export const BREATH_IN = 1;
export const BREATH_OUT = 2;
export const BREATH_DONE = 3;

export function createBreathing() {
  const state = {
    phase: BREATH_GLOW,
    phaseTime: 0,
    breath: 0,
    done: false,
    /** The circle's size: 0 at the bottom of an exhale, 1 at the top of an inhale. */
    fullness: 0,
  };

  function reset() {
    state.phase = BREATH_GLOW;
    state.phaseTime = 0;
    state.breath = 0;
    state.done = false;
    state.fullness = 0;
  }

  /** One fixed step; `onInhale` fires at the start of each breath, for the soft tone. */
  function step(dt, onInhale) {
    if (state.done) return;
    state.phaseTime += dt;
    if (state.phase === BREATH_GLOW) {
      state.fullness = Math.min(1, state.phaseTime / BREATH.glowSeconds);
      if (state.phaseTime >= BREATH.glowSeconds) {
        state.phase = BREATH_IN;
        state.phaseTime = 0;
        state.breath = 1;
        if (onInhale) onInhale();
      }
    } else if (state.phase === BREATH_IN) {
      const progress = Math.min(1, state.phaseTime / BREATH.inSeconds);
      state.fullness = progress;
      if (progress >= 1) {
        state.phase = BREATH_OUT;
        state.phaseTime = 0;
      }
    } else if (state.phase === BREATH_OUT) {
      const progress = Math.min(1, state.phaseTime / BREATH.outSeconds);
      state.fullness = 1 - progress;
      if (progress >= 1) {
        if (state.breath >= BREATH.breaths) {
          state.phase = BREATH_DONE;
          state.done = true;
          state.fullness = 0;
        } else {
          state.breath += 1;
          state.phase = BREATH_IN;
          state.phaseTime = 0;
          if (onInhale) onInhale();
        }
      }
    }
  }

  /** The word the cue shows right now: the glow's welcome, or the breath's instruction. */
  function cueWord() {
    if (state.phase === BREATH_GLOW) return 'the constellation is tucked in';
    if (state.phase === BREATH_IN) return 'breathe in…';
    if (state.phase === BREATH_OUT) return 'breathe out…';
    return 'good night';
  }

  return { state, reset, step, cueWord };
}
