// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The session moves through four screens: title, play, breathing and good night.
// There is no score, no timer and no fail state anywhere in the loop.
//
// ?seed=N fixes the sky's layout. ?shot=start|dimmed|breath (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createConstellation, EVENT_COMPLETE, EVENT_SETTLED } from './constellation.js';
import { sessionProgress, volumeAt } from './dimmer.js';
import { createBreathing } from './breathing.js';
import { createSoundscape } from './soundscape.js';
import { ACTION_BEGIN, ACTION_MUTE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './renderer.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const puzzle = createConstellation();
const breathing = createBreathing();
const soundscape = createSoundscape();
const renderer = createRenderer(canvas, createRandom(seed));

function runShot(name) {
  const scene = stageShot(name, puzzle, breathing);
  const progress = sessionProgress(puzzle.state.settledCount, puzzle.stars.length);
  let painted = 0;
  function paint() {
    renderer.draw(scene.screen, puzzle, breathing, progress, 12, false);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function progress() {
    return sessionProgress(puzzle.state.settledCount, puzzle.stars.length);
  }

  function beginSession() {
    soundscape.start();
    soundscape.setVolume(volumeAt(progress()));
    input.takeDragTurn();
    puzzle.reset();
    breathing.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Turn the ring, gently, until each sleepy star finds its home.');
  }

  function beginBreathing() {
    screen = SCREEN_BREATH;
    breathing.reset();
    announce('All seven stars are tucked in. Now breathe, slow and easy.');
  }

  function endSession() {
    screen = SCREEN_END;
    announce('Good night. The constellation is tucked in.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = soundscape.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_BEGIN && screen === SCREEN_TITLE) beginSession();
    else if (actions & ACTION_BEGIN && screen === SCREEN_END) beginSession();
    else if (actions & ACTION_RESTART && screen === SCREEN_END) beginSession();
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      puzzle.idle(STEP);
      return;
    }
    if (screen === SCREEN_BREATH) {
      breathing.step(STEP, () => soundscape.breatheIn());
      if (breathing.state.done) endSession();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const dragTurn = input.takeDragTurn();
    const events = puzzle.step(STEP, input.direction(), dragTurn);
    if (events & EVENT_SETTLED) {
      const settled = puzzle.state.settledCount;
      soundscape.chime(settled - 1);
      soundscape.setVolume(volumeAt(progress()));
      announce(`${puzzle.state.lastSettled ?? 'A star'} found its home. ${puzzle.stars.length - settled} still wandering.`);
    }
    if (events & EVENT_COMPLETE) beginBreathing();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    time += 1 / 60;
    renderer.draw(screen, puzzle, breathing, progress(), time, soundscape.isMuted());
  }

  // Starting the sound needs a gesture; the first pointer or key press opens it.
  window.addEventListener('pointerdown', () => soundscape.start(), { once: true });
  window.addEventListener('keydown', () => soundscape.start(), { once: true });

  // A handle for automated playtests: the live state, read-only from outside.
  window.__lullock = {
    puzzle,
    breathing,
    get screen() {
      return screen;
    },
    get screenName() {
      return ['title', 'play', 'breath', 'end'][screen];
    },
  };

  announce('Lullock. A bedtime puzzle: turn the ring until each sleepy star finds its home. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
