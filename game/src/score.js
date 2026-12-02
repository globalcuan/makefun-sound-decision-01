// Scoring for SOUND DECISION.
//
// A correct answer is worth a flat base, plus a bonus for the streak you were
// already on when you answered, plus a speed bonus that shrinks as the
// per-sentence countdown runs down. A wrong answer or a timeout is worth 0 and
// resets the streak. Nothing here touches the DOM: this module is pure so the
// state machine can ask it questions and the screens can render its numbers.

/** Points for any correct answer, before bonuses. */
export const BASE_POINTS = 100;
/** Extra points per already-earned streak step, capped so long runs stay sane. */
export const STREAK_POINTS = 15;
/** Streak steps that still earn a bonus. */
export const STREAK_CAP = 5;
/** Points per whole second left on the countdown when you answer. */
export const SPEED_POINTS_PER_SECOND = 4;
/** The countdown each sentence starts with, for clamping the speed bonus. */
export const SECONDS_PER_SENTENCE = 15;

/**
 * Points for one answer. `streak` is the streak *before* this answer (0 when
 * the last answer was wrong), `secondsLeft` is the whole seconds remaining on
 * the countdown. A wrong answer or a timeout scores nothing.
 */
export function pointsFor(correct, streak, secondsLeft = 0) {
  if (!correct) return 0;
  const streakBefore = Math.max(0, Math.floor(streak));
  const streakBonus = STREAK_POINTS * Math.min(streakBefore, STREAK_CAP);
  const seconds = Math.max(0, Math.min(SECONDS_PER_SENTENCE, Math.floor(secondsLeft)));
  const speedBonus = SPEED_POINTS_PER_SECOND * seconds;
  return BASE_POINTS + streakBonus + speedBonus;
}

/**
 * Tracks a whole round: score, current streak, best streak, correct count and
 * the misses (so the end screen can list them).
 */
export class ScoreKeeper {
  constructor() {
    this.reset();
  }

  /** Back to a fresh round. */
  reset() {
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correct = 0;
    this.answered = 0;
    /** One entry per miss, in the order they happened. */
    this.misses = [];
  }

  /** Questions answered so far (right plus wrong). */
  get total() {
    return this.answered;
  }

  /** Correct answers as a fraction of answered ones, 0 when none yet. */
  get accuracy() {
    return this.answered === 0 ? 0 : this.correct / this.answered;
  }

  /**
   * Records one answer and returns the points it earned. `miss` is stored on
   * the miss list when the answer is wrong (typically { text, choices, answer,
   * picked, why }); it is ignored on a correct answer.
   */
  record(correct, secondsLeft = 0, miss = null) {
    this.answered += 1;
    if (correct) {
      const points = pointsFor(true, this.streak, secondsLeft);
      this.score += points;
      this.streak += 1;
      this.correct += 1;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      return points;
    }
    this.streak = 0;
    if (miss !== null && miss !== undefined) this.misses.push(miss);
    return 0;
  }
}
