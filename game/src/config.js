// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 330 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring the sleepy stars ride on, around the little moon at the centre. */
export const RING = { radius: 225 };

/** How fast the ring may turn, in degrees a second: slow on purpose, nothing ever hurries. */
export const TURN = {
  keySpeed: 22,
  maxSpeed: 48,
  /** How quickly a flung ring coasts to a stop (per second). */
  drag: 1.6,
  /** The ring's own idle drift on the title screen, degrees a second. */
  idleDrift: 3,
};

/** A piece settles when its angle is this close to its home slot, in degrees. */
export const SETTLE = {
  snapDegrees: 7,
  nearDegrees: 30,
  /** Seconds the settle glide takes: unhurried, never a snap. */
  glideSeconds: 0.8,
};

/** The seven sleepy stars, each with a home angle on the ring, a soft colour and a name. */
export const STARS = [
  { name: 'Ember', home: 12, offset: 150, colour: '#f2c9a0' },
  { name: 'Hush', home: 58, offset: -110, colour: '#c9d6f2' },
  { name: 'Wren', home: 104, offset: 195, colour: '#f2d8e8' },
  { name: 'Moss', home: 152, offset: -165, colour: '#cfe8c9' },
  { name: 'Lumen', home: 204, offset: 80, colour: '#f7ecc8' },
  { name: 'Pip', home: 252, offset: -135, colour: '#d9c9f2' },
  { name: 'Nocturne', home: 308, offset: 170, colour: '#bfe3e8' },
];

/** How the night deepens as stars settle: brightness falls, the dark veil thickens. */
export const DIMMING = {
  brightnessStart: 1,
  brightnessEnd: 0.45,
  veilStart: 0.1,
  veilEnd: 0.55,
};

/** The soundscape's volume at the start of the session and when the last star settles. */
export const QUIETING = { volumeStart: 0.5, volumeEnd: 0.1 };

/** The closing breathing cue: three slow breaths, in then out. */
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  outSeconds: 6,
  /** Seconds the finished constellation glows before the first breath. */
  glowSeconds: 1.6,
};

/** The chime each settling star plays, one step up the pentatonic ladder per star. */
export const CHIME_FREQUENCIES = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 1046.5];

export const PALETTE = {
  skyTop: '#2c3550',
  skyBottom: '#171c30',
  skyTopDim: '#141828',
  skyBottomDim: '#0a0c18',
  moon: '#f4ead2',
  moonGlow: '#e8d9a8',
  ring: '#8b93b8',
  text: '#e9e6f2',
  muted: '#a9aec9',
  faint: '#6f7594',
  veil: '#05060f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
