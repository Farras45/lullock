// The soundscape, synthesized in code with WebAudio: no audio files, nothing fetched.
// A soft two-note pad hums underneath the whole session, and each settling star rings one
// gentle chime a step up the pentatonic ladder. The volume is set from outside, and every
// change glides over a second or two, so the quieting is always smooth, never a step down.

import { CHIME_FREQUENCIES } from './config.js';

export function createSoundscape() {
  let context = null;
  let padGain = null;
  let padFilter = null;
  let muted = false;
  let started = false;
  let lastVolume = 0;

  /** Build the audio graph on the first user gesture; browsers forbid sound before one. */
  function start() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
      padFilter = context.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 720;
      padFilter.Q.value = 0.4;
      padGain = context.createGain();
      padGain.gain.value = 0;
      padFilter.connect(padGain);
      padGain.connect(context.destination);

      // Two detuned sines a fifth apart, breathing slowly through the filter: the night hum.
      const notes = [110, 164.81];
      for (const frequency of notes) {
        const voice = context.createOscillator();
        voice.type = 'sine';
        voice.frequency.value = frequency;
        voice.detune.value = (frequency === 110 ? -4 : 3);
        const voiceGain = context.createGain();
        voiceGain.gain.value = 0.5;
        voice.connect(voiceGain);
        voiceGain.connect(padFilter);
        voice.start();
      }
      // A slow swell, one rise and fall a minute, so the hum never sits perfectly still.
      const swell = context.createOscillator();
      swell.type = 'sine';
      swell.frequency.value = 1 / 60;
      const swellGain = context.createGain();
      swellGain.gain.value = 0.18;
      swell.connect(swellGain);
      swellGain.connect(padGain.gain);
      swell.start();
    } catch {
      // No audio on this machine: the game stays silent and keeps working.
      context = null;
      padGain = null;
      padFilter = null;
    }
  }

  /** Ease the pad toward a new master volume over about two seconds. */
  function setVolume(volume) {
    lastVolume = volume;
    if (context === null || padGain === null) return;
    const target = muted ? 0 : volume;
    const now = context.currentTime;
    padGain.gain.cancelScheduledValues(now);
    padGain.gain.setTargetAtTime(target, now, 0.8);
    padFilter.frequency.setTargetAtTime(720 - 320 * (1 - volume / 0.5), now, 1.2);
  }

  /** One soft chime for a settling star; the pitch climbs with each star that finds home. */
  function chime(settledCount) {
    if (context === null || muted) return;
    const now = context.currentTime;
    const frequency = CHIME_FREQUENCIES[Math.min(settledCount, CHIME_FREQUENCIES.length - 1)];
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.value = frequency;
    const fifth = context.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = frequency * 1.5;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.04, lastVolume * 0.5), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.8);
    const fifthGain = context.createGain();
    fifthGain.gain.value = 0.25;
    voice.connect(gain);
    fifth.connect(fifthGain);
    fifthGain.connect(gain);
    gain.connect(context.destination);
    voice.start(now);
    fifth.start(now);
    voice.stop(now + 3);
    fifth.stop(now + 3);
  }

  /** A breath of air on each inhale, so the breathing cue is heard as well as seen. */
  function breatheIn() {
    if (context === null || muted) return;
    const now = context.currentTime;
    const voice = context.createOscillator();
    voice.type = 'sine';
    voice.frequency.setValueAtTime(196, now);
    voice.frequency.linearRampToValueAtTime(220, now + 3.5);
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(Math.max(0.03, lastVolume * 0.22), now + 1.5);
    gain.gain.linearRampToValueAtTime(0, now + 4);
    voice.connect(gain);
    gain.connect(context.destination);
    voice.start(now);
    voice.stop(now + 4.2);
  }

  function toggleMute() {
    muted = !muted;
    setVolume(lastVolume);
    return muted;
  }

  return { start, setVolume, chime, breatheIn, toggleMute, isMuted: () => muted };
}
