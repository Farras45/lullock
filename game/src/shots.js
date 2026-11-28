// The screenshot scenes behind ?shot=start|dimmed|breath. Each one stages a real,
// reachable state of the puzzle and returns the screen to draw over it, so the frame is
// what a genuine session looks like at that point and the same seed always gives the
// same frame. No scene is composited or edited: the renderer paints the live state.

import { BREATH_IN } from './breathing.js';
import { SCREEN_BREATH, SCREEN_PLAY } from './renderer.js';

/**
 * Set `puzzle` and `breathing` to the named scene and return the screen to draw:
 * - start: the ring turned so one star (Hush) is drifting close to its home slot,
 *   which lights up to guide the turn; nothing settled yet, the scene still bright.
 * - dimmed: five stars tucked in, the sixth (Pip) near its slot; the night is visibly
 *   deeper and the tally at the foot shows five stars lit.
 * - breath: all seven stars home, the first slow inhale halfway through, the breathing
 *   circle swollen around the moon and the cue word on screen.
 */
export function stageShot(name, puzzle, breathing) {
  puzzle.reset();
  breathing.reset();
  if (name === 'dimmed') {
    for (let index = 0; index < 5; index += 1) {
      puzzle.stars[index].settled = true;
    }
    puzzle.state.settledCount = 5;
    puzzle.state.ringAngle = 120;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'breath') {
    for (const star of puzzle.stars) star.settled = true;
    puzzle.state.settledCount = puzzle.stars.length;
    puzzle.state.complete = true;
    breathing.state.phase = BREATH_IN;
    breathing.state.phaseTime = 2;
    breathing.state.fullness = 0.5;
    breathing.state.breath = 1;
    return { screen: SCREEN_BREATH };
  }
  puzzle.state.ringAngle = 95;
  return { screen: SCREEN_PLAY };
}
