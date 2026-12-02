// The state machine for SOUND DECISION.
//
// A tiny plain-object game state is rendered by render.js and mutated here in
// response to input, a countdown, and the pause between questions. This module
// is also the entry point: it attaches input and either starts on the how-to
// screen or stages a deterministic screenshot scene when ?shot= is present.

import { buildRound } from './rounds.js';
import { ScoreKeeper, SECONDS_PER_SENTENCE } from './score.js';
import { render } from './render.js';
import { attachInput } from './input.js';

/** How long the revealed answer and its explanation banner stay up. */
const REVEAL_MS = 1600;
/** Countdown repaint interval; the clock itself is wall-time based. */
const TICK_MS = 100;
/** Seed used when a shot URL omits &seed=N. */
const DEFAULT_SEED = 7;

let state = { screen: 'howto' };
let round = [];
let keeper = new ScoreKeeper();

let ticker = null;
let advanceTimer = null;

/** Redraws whichever screen state.screen names. */
function draw() {
  render(state);
}

/** Copies ScoreKeeper's numbers onto the render state. */
function syncScore() {
  state.score = keeper.score;
  state.streak = keeper.streak;
  state.bestStreak = keeper.bestStreak;
  state.correct = keeper.correct;
  state.misses = keeper.misses.slice();
  state.accuracy = keeper.accuracy;
}

/** Stops the per-sentence countdown, if it is running. */
function stopTicker() {
  if (ticker !== null) {
    clearInterval(ticker);
    ticker = null;
  }
}

/** Stops the countdown and any pending advance between questions. */
function stopClock() {
  stopTicker();
  if (advanceTimer !== null) {
    clearTimeout(advanceTimer);
    advanceTimer = null;
  }
}

/** Repaints the countdown in place so ticks don't rebuild the whole screen. */
function paintTimer() {
  const root = document.getElementById('app') || document.body;
  const left = Math.max(0, Math.min(SECONDS_PER_SENTENCE, state.secondsLeft ?? 0));
  const fill = root.querySelector('.timer-fill');
  const label = root.querySelector('.timer-seconds');
  const timer = root.querySelector('.timer');

  if (fill) fill.style.width = `${(left / SECONDS_PER_SENTENCE) * 100}%`;
  if (label) label.textContent = `${Math.ceil(left)}s`;
  if (timer) timer.classList.toggle('timer-low', left <= 5);
}

/** Runs the soft countdown for the current question. */
function startClock() {
  stopTicker();
  state.secondsLeft = SECONDS_PER_SENTENCE;
  const endsAt = performance.now() + SECONDS_PER_SENTENCE * 1000;

  ticker = setInterval(() => {
    state.secondsLeft = Math.max(0, (endsAt - performance.now()) / 1000);
    paintTimer();
    if (state.secondsLeft <= 0) {
      stopTicker();
      answer(null);
    }
  }, TICK_MS);
}

/** Loads the first question of `seed` and begins play. */
function startRound(seed) {
  stopClock();
  round = buildRound(seed);
  keeper = new ScoreKeeper();

  state = {
    screen: 'play',
    index: 0,
    total: round.length,
    question: round[0],
    picked: null,
    revealed: false,
    lastAnswer: null,
    secondsLeft: SECONDS_PER_SENTENCE,
  };
  syncScore();
  draw();
  startClock();
}

/**
 * Scores the current question. `picked` is a choice index, or null for a
 * timeout. Reveals the answer and schedules the move to the next question.
 */
function answer(picked) {
  if (state.screen !== 'play' || state.revealed) return;

  stopTicker();
  const question = state.question;
  const choice = picked === null || picked === undefined ? null : picked;
  const valid = choice !== null && choice >= 0 && choice < question.choices.length;
  const correct = valid && choice === question.answer;
  const secondsLeft = Math.max(0, state.secondsLeft ?? 0);

  const miss = correct
    ? null
    : {
        text: question.text,
        choices: question.choices.slice(),
        answer: question.answer,
        picked: valid ? choice : null,
        why: question.why,
      };

  keeper.record(correct, secondsLeft, miss);
  syncScore();

  state.picked = valid ? choice : null;
  state.revealed = true;
  state.total = round.length;
  state.lastAnswer = { correct, picked: state.picked, question };
  draw();

  advanceTimer = setTimeout(advance, REVEAL_MS);
}

/** Moves to the next question, or ends the round after the last one. */
function advance() {
  advanceTimer = null;
  if (state.screen !== 'play') return;

  const next = state.index + 1;
  if (next >= round.length) {
    finishRound();
    return;
  }

  state.index = next;
  state.question = round[next];
  state.picked = null;
  state.revealed = false;
  state.secondsLeft = SECONDS_PER_SENTENCE;
  state.total = round.length;
  draw();
  startClock();
}

/** Shows the end screen with the finished round's numbers. */
function finishRound() {
  stopClock();
  syncScore();
  state.screen = 'end';
  state.picked = null;
  state.revealed = false;
  state.total = round.length;
  state.index = round.length - 1;
  draw();
}

/** A fresh random seed for a normal (non-staged) round. */
function randomSeed() {
  return Math.floor(Math.random() * 0x100000000);
}

/* ------------------------------------------------------------------ */
/* Screenshot staging                                                  */
/* ------------------------------------------------------------------ */

/** Reads ?seed=N, falling back to a fixed seed. */
function shotSeed(params) {
  if (!params.has('seed')) return DEFAULT_SEED;
  const seed = Number(params.get('seed'));
  return Number.isFinite(seed) ? seed : DEFAULT_SEED;
}

/**
 * Answers the first `count` questions of `round` correctly with fixed
 * countdown values, so staged scores and streaks are reproducible.
 */
function stageCorrectAnswers(count) {
  const speeds = [12, 9, 14, 11, 13, 10];
  for (let i = 0; i < count && i < round.length; i += 1) {
    keeper.record(true, speeds[i % speeds.length], null);
  }
}

/**
 * Builds the exact scene named by ?shot= and marks the page shot-ready.
 * An unrecognised shot name falls back to the how-to screen, so a typo in a
 * capture URL still renders a real screen instead of an empty page.
 */
function stageShot(shot, params) {
  stopClock();
  const seed = shotSeed(params);

  if (shot === 'howto' || (shot !== 'play' && shot !== 'end')) {
    state = { screen: 'howto' };
    draw();
  } else if (shot === 'play') {
    round = buildRound(seed);
    keeper = new ScoreKeeper();
    stageCorrectAnswers(2); // questions 1 and 2 are correct
    if (round.length < 3) {
      // Never stage past the end of a short round.
      state = { screen: 'howto' };
      draw();
      document.title = 'shot-ready';
      return;
    }

    state = {
      screen: 'play',
      index: 2, // question 3
      total: round.length,
      question: round[2],
      picked: null,
      revealed: false,
      lastAnswer: {
        correct: true,
        picked: round[1].answer,
        question: round[1],
      },
      secondsLeft: SECONDS_PER_SENTENCE,
    };
    syncScore();
    draw();
  } else if (shot === 'end') {
    round = buildRound(seed);
    keeper = new ScoreKeeper();
    const missIndexes = new Set([3, 6]); // exactly two misses

    round.forEach((question, index) => {
      if (missIndexes.has(index)) {
        const picked = (question.answer + 1) % question.choices.length;
        keeper.record(false, 0, {
          text: question.text,
          choices: question.choices.slice(),
          answer: question.answer,
          picked,
          why: question.why,
        });
      } else {
        keeper.record(true, 10 - (index % 4));
      }
    });

    state = {
      screen: 'end',
      index: round.length - 1,
      total: round.length,
      question: null,
      picked: null,
      revealed: false,
      lastAnswer: null,
    };
    syncScore();
    draw();
  }

  document.title = 'shot-ready';
}

/* ------------------------------------------------------------------ */
/* Boot                                                                */
/* ------------------------------------------------------------------ */

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (shot) {
  stageShot(shot, params);
} else {
  state = { screen: 'howto' };
  draw();
}

attachInput({
  onChoice(index) {
    if (state.screen === 'play' && !state.revealed) answer(index);
  },
  onPrimary() {
    if (state.screen === 'howto' || state.screen === 'end') startRound(randomSeed());
  },
});
