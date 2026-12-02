// Screen rendering for SOUND DECISION.
//
// Every function here is a pure read of a plain state object: it wipes the
// screen root and rebuilds one screen with DOM nodes (no innerHTML, no
// listeners of its own). input.js owns all interaction and finds its targets
// through the hooks emitted below, so the two modules never import each other.
//
// Expected state, all optional unless noted:
//   screen        'howto' | 'play' | 'end'          (render() dispatches on it)
//   index         0-based question number           (play)
//   total         questions in the round, 10       (play, end)
//   question      { text, choices, answer, why }   (play)
//   picked        index chosen this question, or null
//   revealed      true once this question is scored
//   lastAnswer    { correct, picked, question } for the explanation banner
//   score, streak, bestStreak, correct, misses
//   accuracy      fraction; derived from correct/total when absent
//   secondsLeft   time on the soft countdown (play)
//
// DOM contract for index.html / main.js:
//   #app                  mount point (falls back to <body>)
//   .screen               the screen wrapper; one of .screen-howto/-play/-end
//   [data-choice-index]   a choice card (0-3), a <button class="choice">
//   [data-action]         start / again buttons, handled by onPrimary
//   .blank                the gap in the sentence (empty until filled)

import { SECONDS_PER_SENTENCE } from './score.js';

/** The token that marks the missing word in a sentence. */
export const BLANK = '____';

/** Small element factory: tag, class list, text content, extra props. */
function el(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

/** Finds the screen root, empties it, and returns it. */
function resetRoot() {
  const root = document.getElementById('app') || document.body;
  root.replaceChildren();
  return root;
}

/** Splits a sentence on the blank, rendering the gap as an underlined span. */
function sentenceElement(text, fill = '') {
  const sentence = el('p', 'sentence');
  const parts = String(text).split(BLANK);
  parts.forEach((part, i) => {
    if (part) sentence.appendChild(document.createTextNode(part));
    if (i === parts.length - 1) return;
    const blank = el('span', 'blank', fill);
    if (!fill) blank.setAttribute('aria-label', 'missing word');
    else blank.classList.add('blank-filled');
    sentence.appendChild(blank);
  });
  return sentence;
}

/** The numbered choice cards. Hooks: data-choice-index, .correct/.wrong/.picked. */
function choiceGrid(question, { picked = null, revealed = false, disabled = false } = {}) {
  const grid = el('div', 'choices');
  question.choices.forEach((word, index) => {
    const card = el('button', 'choice');
    card.type = 'button';
    card.dataset.choiceIndex = String(index);
    card.appendChild(el('span', 'choice-key', String(index + 1)));
    card.appendChild(el('span', 'choice-word', word));

    if (disabled || revealed) card.disabled = true;
    if (picked === index) card.classList.add('picked');
    if (revealed) {
      if (index === question.answer) {
        card.classList.add('correct');
        card.setAttribute('aria-label', `${word}, correct answer`);
      } else if (picked === index) {
        card.classList.add('wrong');
        card.setAttribute('aria-label', `${word}, your answer, incorrect`);
      }
    }
    grid.appendChild(card);
  });
  return grid;
}

/** "Correct — 'their'" / "Not quite — ..." banner for the previous answer. */
function feedbackBanner(lastAnswer) {
  if (!lastAnswer || !lastAnswer.question) return null;
  const { question, correct, picked } = lastAnswer;
  const rightWord = question.choices[question.answer];
  const pickedWord = picked === null || picked === undefined ? null : question.choices[picked];

  const banner = el('div', `banner ${correct ? 'banner-correct' : 'banner-wrong'}`);
  banner.setAttribute('role', 'status');

  const title = el('p', 'banner-title');
  if (correct) {
    title.textContent = `Correct — “${rightWord}”`;
  } else if (pickedWord && pickedWord !== rightWord) {
    title.textContent = `Not quite — “${pickedWord}” should be “${rightWord}”`;
  } else {
    title.textContent = `Not quite — it's “${rightWord}”`;
  }
  banner.appendChild(title);
  banner.appendChild(el('p', 'banner-why', question.why));
  return banner;
}

/** The soft countdown: a shrinking bar plus the whole seconds left. */
function timerElement(secondsLeft) {
  const total = SECONDS_PER_SENTENCE;
  const left = Math.max(0, Math.min(total, secondsLeft ?? total));
  const timer = el('div', `timer${left <= 5 ? ' timer-low' : ''}`);
  timer.setAttribute('role', 'timer');
  timer.setAttribute('aria-label', `${Math.ceil(left)} seconds left`);

  const track = el('div', 'timer-track');
  const fill = el('div', 'timer-fill');
  fill.style.width = `${(left / total) * 100}%`;
  track.appendChild(fill);

  timer.appendChild(track);
  timer.appendChild(el('span', 'timer-seconds', `${Math.ceil(left)}s`));
  return timer;
}

/** Round progress, streak, score and countdown above the sentence. */
function hud(state, total) {
  const bar = el('header', 'hud');

  const round = el('div', 'hud-round');
  round.appendChild(el('span', 'hud-value', `${Math.min(state.index + 1, total)} / ${total}`));
  round.appendChild(el('span', 'hud-label', 'Question'));

  const score = el('div', 'hud-score');
  score.appendChild(el('span', 'hud-value', String(state.score ?? 0)));
  score.appendChild(el('span', 'hud-label', 'Score'));

  const streak = el('div', 'hud-streak');
  streak.appendChild(el('span', 'hud-value', String(state.streak ?? 0)));
  streak.appendChild(el('span', 'hud-label', 'Streak'));

  bar.append(round, streak, score, timerElement(state.secondsLeft));

  const progress = el('div', 'progress');
  const progressFill = el('div', 'progress-fill');
  const answered = Math.max(0, Math.min(1, (state.index ?? 0) / total));
  progressFill.style.width = `${answered * 100}%`;
  progress.appendChild(progressFill);
  bar.appendChild(progress);

  return bar;
}

/** Screen 1: title, rules and one fully worked example. */
export function renderHowTo() {
  const root = resetRoot();
  const screen = el('section', 'screen screen-howto');

  screen.appendChild(el('h1', 'title', 'SOUND DECISION'));

  const example = el('div', 'example');
  const exampleBar = el('div', 'example-bar');
  exampleBar.appendChild(el('span', 'example-tag', 'Worked example'));
  exampleBar.appendChild(el('span', 'example-timer', '15s'));
  example.appendChild(exampleBar);
  example.appendChild(sentenceElement('____ going to love this round.', 'You’re'));
  const exampleChoices = el('div', 'choices choices-example');
  for (const word of ['your', 'you’re']) {
    const card = el('span', `choice${word === 'you’re' ? ' correct' : ''}`);
    card.appendChild(el('span', 'choice-key', word === 'your' ? '1' : '2'));
    card.appendChild(el('span', 'choice-word', word));
    exampleChoices.appendChild(card);
  }
  example.appendChild(exampleChoices);
  example.appendChild(
    el('p', 'example-why', 'You’re is short for “you are”; your shows possession.'),
  );
  screen.appendChild(example);

  screen.appendChild(el('h2', 'tagline', 'Every choice sounds the same. Only one is spelled right.'));

  const rules = el('ul', 'rules');
  const lines = [
    'Ten sentences, one missing word each. Pick the spelling that fits.',
    'Right answers build your streak and earn bonus points. The more seconds left on the clock, the more points you score.',
    'Every answer explains itself — read the banner and learn something.',
    'Click a card, or press 1–4. Enter starts the round.',
  ];
  for (const line of lines) {
    const item = el('li', 'rule', line);
    item.classList.add('rule-item');
    rules.appendChild(item);
  }
  screen.appendChild(rules);

  const start = el('button', 'btn-primary', 'Start the round');
  start.type = 'button';
  start.dataset.action = 'start';
  screen.appendChild(start);

  root.appendChild(screen);
  return screen;
}

/** Screen 2: sentence, cards, HUD and the previous answer's explanation. */
export function renderQuestion(state) {
  const root = resetRoot();
  const total = state.total ?? 10;
  const screen = el('section', 'screen screen-play');
  screen.classList.add('play-layout');

  screen.appendChild(hud(state, total));

  const banner = feedbackBanner(state.lastAnswer);
  if (banner) screen.appendChild(banner);

  const question = state.question;
  if (!question) {
    screen.appendChild(el('p', 'sentence', 'No question loaded.'));
    root.appendChild(screen);
    return screen;
  }

  screen.appendChild(sentenceElement(question.text));
  screen.appendChild(
    choiceGrid(question, {
      picked: state.picked ?? null,
      revealed: Boolean(state.revealed),
    }),
  );

  const hint = el('p', 'hint', 'Click a card or press 1–4');
  screen.appendChild(hint);

  root.appendChild(screen);
  return screen;
}

/** Screen 3: score, accuracy, best streak and every miss with its fix. */
export function renderEnd(state) {
  const root = resetRoot();
  const total = state.total ?? 10;
  const correct = state.correct ?? 0;
  const accuracy = state.accuracy ?? (total ? correct / total : 0);
  const misses = state.misses ?? [];

  const screen = el('section', 'screen screen-end');
  screen.appendChild(el('h2', 'end-title', 'Round complete'));
  screen.appendChild(el('p', 'final-score', String(state.score ?? 0)));
  screen.appendChild(el('p', 'final-label', 'final score'));

  const stats = el('div', 'stats');

  const accuracyStat = el('div', 'stat');
  accuracyStat.appendChild(el('span', 'stat-value', `${Math.round(accuracy * 100)}%`));
  accuracyStat.appendChild(el('span', 'stat-label', `${correct} of ${total} correct`));
  stats.appendChild(accuracyStat);

  const streakStat = el('div', 'stat');
  streakStat.appendChild(el('span', 'stat-value', String(state.bestStreak ?? 0)));
  streakStat.appendChild(el('span', 'stat-label', 'best streak'));
  stats.appendChild(streakStat);

  screen.appendChild(stats);

  const review = el('section', 'review');
  if (misses.length === 0) {
    review.appendChild(el('h3', 'review-title', 'Flawless'));
    review.appendChild(el('p', 'review-empty', 'No misses. Every sentence landed.'));
  } else {
    review.appendChild(
      el('h3', 'review-title', `${misses.length} to review`),
    );
    const list = el('ol', 'miss-list');
    for (const miss of misses) {
      const item = el('li', 'miss-item');
      const rightWord = miss.choices[miss.answer];
      item.appendChild(sentenceElement(miss.text, rightWord));

      const fix = el('p', 'miss-fix');
      fix.appendChild(el('span', 'miss-word', rightWord));
      const pickedWord =
        miss.picked === null || miss.picked === undefined ? null : miss.choices[miss.picked];
      if (pickedWord && pickedWord !== rightWord) {
        fix.appendChild(el('span', 'miss-picked', `you chose “${pickedWord}”`));
      }
      item.appendChild(fix);
      item.appendChild(el('p', 'miss-why', miss.why));
      list.appendChild(item);
    }
    review.appendChild(list);
  }
  screen.appendChild(review);

  const again = el('button', 'btn-primary', 'Play again');
  again.type = 'button';
  again.dataset.action = 'again';
  screen.appendChild(again);

  const hint = el('p', 'hint', 'Press Enter to play another round');
  screen.appendChild(hint);

  root.appendChild(screen);
  return screen;
}

/** Picks the screen named by state.screen (defaults to the how-to screen). */
export function render(state = {}) {
  if (state.screen === 'play') return renderQuestion(state);
  if (state.screen === 'end') return renderEnd(state);
  return renderHowTo(state);
}
