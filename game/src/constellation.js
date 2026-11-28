// The puzzle itself, with no drawing and no browser in it: seven sleepy stars ride one
// slow ring around the little moon. Turning the ring carries every star that has not yet
// found its home; a star that drifts close to its home slot glides in, settles with a soft
// chime, and stays put while the ring keeps turning the rest. Nothing here can fail, rush
// or punish: a missed pass just means turning back, slowly.

import { FIELD, RING, SETTLE, STARS, TURN } from './config.js';

export const EVENT_SETTLED = 1;
export const EVENT_COMPLETE = 2;

function wrapDegrees(angle) {
  let wrapped = angle % 360;
  if (wrapped > 180) wrapped -= 360;
  if (wrapped < -180) wrapped += 360;
  return wrapped;
}

function angleOf(star, ringAngle) {
  return wrapDegrees(star.home + star.offset + ringAngle);
}

export function createConstellation() {
  const stars = STARS.map((definition) => ({
    name: definition.name,
    home: definition.home,
    colour: definition.colour,
    offset: definition.offset,
    settled: false,
    settling: false,
    /** Angle while gliding home; null once the glide is done. */
    glideFrom: null,
    glideProgress: 0,
    /** Its own slow spin, so no star ever sits perfectly still. */
    spin: 0,
  }));
  const state = {
    stars,
    ringAngle: 0,
    ringSpeed: 0,
    settledCount: 0,
    complete: false,
    elapsed: 0,
    /** The name of the star that settled most recently, for the chime and the announcement. */
    lastSettled: null,
  };

  function reset() {
    for (const star of stars) {
      star.settled = false;
      star.settling = false;
      star.glideFrom = null;
      star.glideProgress = 0;
      star.spin = 0;
    }
    state.ringAngle = 0;
    state.ringSpeed = 0;
    state.settledCount = 0;
    state.complete = false;
    state.elapsed = 0;
    state.lastSettled = null;
  }

  /** Where a star is drawn, in degrees around the centre; settled stars sit at home. */
  function starAngle(star) {
    if (star.settled) return star.home;
    if (star.settling) {
      const eased = 1 - (1 - star.glideProgress) * (1 - star.glideProgress);
      // The wrapped delta is the short way home (at most the snap distance).
      return wrapDegrees(star.glideFrom + wrapDegrees(star.home - star.glideFrom) * eased);
    }
    return angleOf(star, state.ringAngle);
  }

  /** How close a star is to home, in degrees; 0 when it sits in its slot. */
  function distanceToHome(star) {
    if (star.settled) return 0;
    return Math.abs(wrapDegrees(starAngle(star) - star.home));
  }

  /** The nearest unsettled star is close enough that its slot lights up to guide the turn. */
  function nearestStar() {
    let best = null;
    let bestDistance = Infinity;
    for (const star of stars) {
      if (star.settled || star.settling) continue;
      const distance = distanceToHome(star);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = star;
      }
    }
    return { star: best, distance: bestDistance };
  }

  /**
   * One fixed step. `turn` is -1, 0 or 1 from the keys; `dragDegrees` is the ring turn a
   * pointer drag asked for this step (0 when no drag). Returns what happened as bit flags.
   */
  function step(dt, turn, dragDegrees) {
    let events = 0;
    state.elapsed += dt;

    if (dragDegrees !== 0) {
      state.ringSpeed = Math.max(-TURN.maxSpeed, Math.min(TURN.maxSpeed, (dragDegrees / dt) * 0.35));
      state.ringAngle = wrapDegrees(state.ringAngle + dragDegrees);
    } else if (turn !== 0) {
      state.ringSpeed = turn * TURN.keySpeed;
      state.ringAngle = wrapDegrees(state.ringAngle + state.ringSpeed * dt);
    } else {
      // No hand on the ring: it coasts to a gentle stop, never a sudden halt.
      state.ringSpeed *= Math.max(0, 1 - TURN.drag * dt);
      if (Math.abs(state.ringSpeed) < 0.2) state.ringSpeed = 0;
      state.ringAngle = wrapDegrees(state.ringAngle + state.ringSpeed * dt);
    }

    for (const star of stars) {
      star.spin = (star.spin + dt * 4) % 360;
      if (star.settling) {
        star.glideProgress = Math.min(1, star.glideProgress + dt / SETTLE.glideSeconds);
        if (star.glideProgress >= 1) {
          star.settling = false;
          star.settled = true;
          state.settledCount += 1;
          state.lastSettled = star.name;
          events |= EVENT_SETTLED;
          if (state.settledCount === stars.length) {
            state.complete = true;
            events |= EVENT_COMPLETE;
          }
        }
      } else if (!star.settled && distanceToHome(star) <= SETTLE.snapDegrees) {
        star.settling = true;
        star.glideFrom = starAngle(star);
        star.glideProgress = 0;
      }
    }
    return events;
  }

  /** Where a star sits on the ring, in field coordinates, for drawing and hit tests. */
  function starPosition(star) {
    const radians = (starAngle(star) * Math.PI) / 180;
    return {
      x: FIELD.centreX + RING.radius * Math.cos(radians),
      y: FIELD.centreY + RING.radius * Math.sin(radians),
    };
  }

  function slotPosition(star) {
    const radians = (star.home * Math.PI) / 180;
    return {
      x: FIELD.centreX + RING.radius * Math.cos(radians),
      y: FIELD.centreY + RING.radius * Math.sin(radians),
    };
  }

  /**
   * The title screen's backdrop: the ring drifts on its own and the stars spin, but
   * nothing settles — the session has not begun yet.
   */
  function idle(dt) {
    state.elapsed += dt;
    state.ringAngle = wrapDegrees(state.ringAngle + TURN.idleDrift * dt);
    for (const star of stars) star.spin = (star.spin + dt * 4) % 360;
  }

  return { state, stars, reset, step, idle, starAngle, starPosition, slotPosition, distanceToHome, nearestStar };
}
