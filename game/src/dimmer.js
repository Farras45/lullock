// How the night deepens and the sound quiets as stars settle. Both curves are smooth
// functions of progress alone, so the scene can never jump: every settled star takes the
// light and the volume one small step down, and nothing else moves them.

import { DIMMING, QUIETING } from './config.js';

/** 0 at the first turn, 1 when the last star is tucked in. */
export function sessionProgress(settledCount, totalStars) {
  if (totalStars <= 0) return 0;
  return Math.min(1, Math.max(0, settledCount / totalStars));
}

/** The scene's brightness multiplier: 1.0 in the bright opening, 0.45 at the dim end. */
export function brightnessAt(progress) {
  return DIMMING.brightnessStart + (DIMMING.brightnessEnd - DIMMING.brightnessStart) * progress;
}

/** The dark veil drawn over the scene: a thin dusk at first, a deep night by the end. */
export function veilAlphaAt(progress) {
  return DIMMING.veilStart + (DIMMING.veilEnd - DIMMING.veilStart) * progress;
}

/** The soundscape's master volume: half at the start, a whisper by the end. */
export function volumeAt(progress) {
  return QUIETING.volumeStart + (QUIETING.volumeEnd - QUIETING.volumeStart) * progress;
}
