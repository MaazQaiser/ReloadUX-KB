/**
 * The voice wave's numbers: how loud the microphone is right now, and how tall
 * a bar is for that. Pure, so the drawing code stays a thin loop.
 */

/** Bars in the wave; the newest sits on the right and older ones drift left. */
export const WAVE_BARS = 48;

/** A new bar every this many milliseconds: fast enough to follow speech, slow enough to read. */
export const WAVE_STEP_MS = 70;

// Room noise sits under the floor; normal speech peaks around the top. Both are RMS of a -1..1 signal.
const NOISE_FLOOR = 0.01;
const SPEECH_PEAK = 0.16;

// A silent bar stays a dot, so a quiet moment reads as "still listening", not as a gap.
const MIN_BAR = 0.12;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Loudness from 0 (silence) to 1 (speaking up), from an analyser's
 * time-domain bytes, where 128 is silence.
 */
export function voiceLevel(samples: ArrayLike<number>): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let index = 0; index < samples.length; index++) {
    const signal = ((samples[index] ?? 128) - 128) / 128;
    sum += signal * signal;
  }
  const rms = Math.sqrt(sum / samples.length);
  // The curve lifts soft speech, so a quiet voice still visibly moves the wave.
  return clamp((rms - NOISE_FLOOR) / (SPEECH_PEAK - NOISE_FLOOR)) ** 0.6;
}

/** A bar's height, as a fraction of the wave's, for a level. */
export function barScale(level: number): number {
  return MIN_BAR + (1 - MIN_BAR) * clamp(level);
}
