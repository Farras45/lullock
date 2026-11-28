// The renderer: everything the player sees, painted on one canvas. A fixed 1280x720
// logical field is scaled to the window, so the layout never depends on the screen size.
// The sky, the little moon, the ring and the stars all darken together with the dimming
// progress, and settled stars glow a little brighter against the deepening night.

import { FIELD, FONT, FONT_UI, PALETTE, RING, BREATH } from './config.js';
import { brightnessAt, veilAlphaAt } from './dimmer.js';
import { BREATH_DONE, BREATH_GLOW } from './breathing.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_BREATH = 2;
export const SCREEN_END = 3;

/** A five-pointed star path, centred at (x, y), outer radius `outer`, inner `inner`. */
function starPath(context, x, y, outer, inner, rotationDegrees) {
  const rotation = (rotationDegrees * Math.PI) / 180 - Math.PI / 2;
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const radius = point % 2 === 0 ? outer : inner;
    const angle = rotation + (point * Math.PI) / 5;
    const px = x + radius * Math.cos(angle);
    const py = y + radius * Math.sin(angle);
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
}

function hexToRgb(hex) {
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16),
  ];
}

function mixHex(a, b, t) {
  const from = hexToRgb(a);
  const to = hexToRgb(b);
  const mixed = from.map((value, index) => Math.round(value + (to[index] - value) * t));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');

  // The night sky's own stars and drifting motes, laid out once from the seed.
  const skyStars = [];
  for (let index = 0; index < 90; index += 1) {
    skyStars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      radius: 0.6 + random() * 1.4,
      phase: random() * Math.PI * 2,
      speed: 0.3 + random() * 0.7,
    });
  }
  const motes = [];
  for (let index = 0; index < 26; index += 1) {
    motes.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      radius: 1.5 + random() * 2.5,
      drift: 2 + random() * 5,
      phase: random() * Math.PI * 2,
    });
  }

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(progress, time) {
    const brightness = brightnessAt(progress);
    const top = mixHex(PALETTE.skyTop, PALETTE.skyTopDim, 1 - brightness);
    const bottom = mixHex(PALETTE.skyBottom, PALETTE.skyBottomDim, 1 - brightness);
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    for (const star of skyStars) {
      const twinkle = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * star.speed + star.phase));
      context.globalAlpha = twinkle * (0.25 + 0.75 * brightness);
      context.fillStyle = '#dfe6ff';
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;

    for (const mote of motes) {
      const x = (mote.x + time * mote.drift) % FIELD.width;
      const y = mote.y + Math.sin(time * 0.4 + mote.phase) * 8;
      context.globalAlpha = 0.16 * brightness;
      context.fillStyle = '#cdd8ff';
      context.beginPath();
      context.arc(x, y, mote.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(progress, breathFullness, screen) {
    const brightness = brightnessAt(progress);
    const glowRadius = 92 + breathFullness * 46;
    const glow = context.createRadialGradient(FIELD.centreX, FIELD.centreY, 20, FIELD.centreX, FIELD.centreY, glowRadius);
    glow.addColorStop(0, `rgba(232, 217, 168, ${0.28 * brightness})`);
    glow.addColorStop(1, 'rgba(232, 217, 168, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(FIELD.centreX, FIELD.centreY, glowRadius, 0, Math.PI * 2);
    context.fill();

    // A crescent moon: one disc with a second disc cut from it, drawn as a single
    // even-odd path so the sky behind it is never erased.
    context.save();
    context.globalAlpha = 0.55 + 0.45 * brightness;
    context.fillStyle = PALETTE.moon;
    context.beginPath();
    context.arc(FIELD.centreX, FIELD.centreY, 52, 0, Math.PI * 2);
    context.arc(FIELD.centreX + 24, FIELD.centreY - 12, 46, 0, Math.PI * 2);
    context.fill('evenodd');
    context.restore();

    if (screen === SCREEN_BREATH) {
      // The breathing circle, swelling and shrinking around the moon with each breath.
      const radius = 84 + breathFullness * 62;
      context.globalAlpha = 0.5;
      context.strokeStyle = PALETTE.moonGlow;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(FIELD.centreX, FIELD.centreY, radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
    }
  }

  function drawRingAndStars(puzzle, progress, time) {
    const brightness = brightnessAt(progress);
    const nearest = puzzle.nearestStar();

    context.globalAlpha = 0.28 * brightness;
    context.strokeStyle = PALETTE.ring;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(FIELD.centreX, FIELD.centreY, RING.radius, 0, Math.PI * 2);
    context.stroke();
    context.globalAlpha = 1;

    // The home slots: faint star outlines, brightening when their star drifts near.
    for (const star of puzzle.stars) {
      const slot = puzzle.slotPosition(star);
      const isNear = nearest.star === star && nearest.distance <= 30;
      const alpha = star.settled ? 0 : (isNear ? 0.85 : 0.3) * brightness;
      context.globalAlpha = alpha;
      context.strokeStyle = star.colour;
      context.lineWidth = isNear ? 2.5 : 1.5;
      starPath(context, slot.x, slot.y, 26, 11, 0);
      context.stroke();
      if (isNear) {
        context.globalAlpha = 0.12;
        context.fillStyle = star.colour;
        starPath(context, slot.x, slot.y, 34, 15, 0);
        context.fill();
      }
    }
    context.globalAlpha = 1;

    // The stars themselves: soft, slowly turning, glowing brighter once tucked in.
    for (const star of puzzle.stars) {
      const position = puzzle.starPosition(star);
      const settledGlow = star.settled || star.settling ? 1 : 0.55 + 0.45 * brightness;
      const glow = context.createRadialGradient(position.x, position.y, 4, position.x, position.y, 40);
      glow.addColorStop(0, star.colour);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      context.globalAlpha = (star.settled ? 0.5 : 0.28) * settledGlow;
      context.fillStyle = glow;
      context.beginPath();
      context.arc(position.x, position.y, 40, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = settledGlow;
      context.fillStyle = star.colour;
      starPath(context, position.x, position.y, 22, 9.5, star.spin);
      context.fill();
      // A sleepy face on each star: two closed eyes, nothing more.
      context.globalAlpha = 0.55 * settledGlow;
      context.strokeStyle = '#3a3450';
      context.lineWidth = 1.6;
      context.beginPath();
      context.arc(position.x - 6, position.y - 2, 3.2, Math.PI * 1.15, Math.PI * 1.85);
      context.stroke();
      context.beginPath();
      context.arc(position.x + 6, position.y - 2, 3.2, Math.PI * 1.15, Math.PI * 1.85);
      context.stroke();
      context.globalAlpha = 1;

      if (star.settling) {
        context.globalAlpha = 0.5 * star.glideProgress;
        context.strokeStyle = star.colour;
        context.lineWidth = 2;
        starPath(context, position.x, position.y, 28, 12, star.spin);
        context.stroke();
        context.globalAlpha = 1;
      }
    }

    // Seven small stars at the foot of the screen: the quiet tally of who is tucked in.
    for (let index = 0; index < puzzle.stars.length; index += 1) {
      const x = FIELD.centreX - 108 + index * 36;
      const y = FIELD.height - 34;
      context.globalAlpha = puzzle.stars[index].settled ? 0.95 : 0.3;
      context.fillStyle = puzzle.stars[index].colour;
      starPath(context, x, y, 9, 4, 0);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawText(text, x, y, size, colour, font, align) {
    context.globalAlpha = 1;
    context.fillStyle = colour;
    context.font = `${size}px ${font}`;
    context.textAlign = align ?? 'center';
    context.textBaseline = 'middle';
    context.fillText(text, x, y);
  }

  function draw(screen, puzzle, breathing, progress, time, muted) {
    context.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
    drawSky(progress, time);
    drawMoon(progress, breathing.state.fullness, screen);
    drawRingAndStars(puzzle, progress, time);

    // The night veil: the whole scene dims smoothly as the session winds down.
    // The words are drawn after it, so they stay readable even in the deep dark.
    context.globalAlpha = veilAlphaAt(progress);
    context.fillStyle = PALETTE.veil;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;

    drawWords(screen, puzzle, breathing, muted);
  }

  function drawWords(screen, puzzle, breathing, muted) {
    const wandering = puzzle.stars.length - puzzle.state.settledCount;
    if (screen === SCREEN_TITLE) {
      drawText('Lullock', FIELD.centreX, 108, 64, PALETTE.text, FONT);
      drawText('the bedtime puzzle that dims you to sleep', FIELD.centreX, 158, 22, PALETTE.muted, FONT_UI);
      drawText('Turn the ring, gently, until each sleepy star finds its home.', FIELD.centreX, FIELD.height - 96, 20, PALETTE.text, FONT_UI);
      drawText('Drag in a circle, or use ← → · click or press Space to begin', FIELD.centreX, FIELD.height - 66, 17, PALETTE.muted, FONT_UI);
    } else if (screen === SCREEN_PLAY) {
      drawText('Lullock', 96, 44, 26, PALETTE.text, FONT, 'left');
      const status = wandering === 0
        ? 'all seven stars are tucked in'
        : wandering === 1
          ? 'one star still wandering…'
          : `${wandering} stars still wandering…`;
      drawText(status, FIELD.centreX, FIELD.height - 96, 20, PALETTE.text, FONT_UI);
      drawText('no hurry · nothing to win · just turn the ring', FIELD.centreX, FIELD.height - 66, 15, PALETTE.muted, FONT_UI);
      if (muted) drawText('sound off — press M for a soft hum', FIELD.width - 96, 44, 15, PALETTE.muted, FONT_UI, 'right');
    } else if (screen === SCREEN_BREATH) {
      drawText('Lullock', 96, 44, 26, PALETTE.text, FONT, 'left');
      const word = breathing.cueWord();
      const size = breathing.state.phase === BREATH_GLOW ? 26 : 44;
      drawText(word, FIELD.centreX, FIELD.height - 118, size, PALETTE.text, FONT);
      if (breathing.state.phase !== BREATH_GLOW) {
        drawText(`breath ${breathing.state.breath} of ${BREATH.breaths}`, FIELD.centreX, FIELD.height - 78, 17, PALETTE.muted, FONT_UI);
      }
    } else if (screen === SCREEN_END) {
      drawText('good night', FIELD.centreX, FIELD.height - 128, 40, PALETTE.text, FONT);
      drawText('the constellation is tucked in — sleep well', FIELD.centreX, FIELD.height - 84, 19, PALETTE.muted, FONT_UI);
      drawText('click or press R to begin again', FIELD.centreX, FIELD.height - 54, 16, PALETTE.muted, FONT_UI);
    }
  }

  return { draw };
}
