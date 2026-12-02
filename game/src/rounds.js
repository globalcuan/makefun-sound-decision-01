// Round building for SOUND DECISION: a small seeded RNG so a round is
// reproducible from its seed (the ?seed=N screenshot staging depends on this),
// and buildRound(), which picks ten sentences and shuffles their choices.

import { SENTENCES } from './words.js';

/** How many sentences make one round. */
export const ROUND_LENGTH = 10;

/**
 * mulberry32: a compact 32-bit seeded PRNG. Returns a function that yields
 * floats in [0, 1) on a fixed, deterministic sequence for a given seed.
 */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher-Yates: returns a new array with `list`'s items shuffled by `rng`. */
function shuffled(list, rng) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Picks `count` distinct indexes from `length`, in a seeded random order. */
function sampleIndexes(length, count, rng) {
  const pool = Array.from({ length }, (_, i) => i);
  return shuffled(pool, rng).slice(0, count);
}

/**
 * Builds one round from `seed`: ten distinct sentences, each with its choices
 * shuffled, and `answer` updated to the correct index in the new order.
 * Each item is { text, choices, answer, why }.
 */
export function buildRound(seed) {
  if (SENTENCES.length < ROUND_LENGTH) {
    throw new Error(`buildRound: need at least ${ROUND_LENGTH} sentences, found ${SENTENCES.length}`);
  }
  const rng = mulberry32(seed ?? Date.now());
  return sampleIndexes(SENTENCES.length, ROUND_LENGTH, rng).map((index) => {
    const sentence = SENTENCES[index];
    const correctWord = sentence.choices[sentence.answer];
    const choices = shuffled(sentence.choices, rng);
    return {
      text: sentence.text,
      choices,
      answer: choices.indexOf(correctWord),
      why: sentence.why,
    };
  });
}
