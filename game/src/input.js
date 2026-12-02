// Interaction for SOUND DECISION.
//
// One listener per event type on the document, delegated to the hooks render.js
// emits: clicking [data-choice-index] picks a card, clicking [data-action]
// presses the screen's primary button. Keyboard: 1-4 pick a card, Enter or
// Space presses the primary button. main.js decides whether a given event is
// meaningful for the current screen, so this module stays oblivious to game
// state.

/** Keys 1-4 map to choice indexes 0-3. */
const CHOICE_KEYS = { 1: 0, 2: 1, 3: 2, 4: 3 };

/**
 * Wires delegated click and key handlers.
 *
 * handlers.onChoice(index)  a choice card was chosen (0-based)
 * handlers.onPrimary(action) a [data-action] button was chosen, or Enter/Space
 *
 * Returns a function that removes both listeners.
 */
export function attachInput({ onChoice, onPrimary } = {}) {
  const choose = (index) => {
    if (typeof onChoice === 'function') onChoice(index);
  };
  const primary = (action) => {
    if (typeof onPrimary === 'function') onPrimary(action);
  };

  const handleClick = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    const card = target.closest('[data-choice-index]');
    if (card) {
      const index = Number(card.dataset.choiceIndex);
      if (Number.isInteger(index) && index >= 0) choose(index);
      return;
    }

    const button = target.closest('[data-action]');
    if (button) primary(button.dataset.action);
  };

  const handleKeydown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const choiceIndex = CHOICE_KEYS[event.key];
    if (choiceIndex !== undefined) {
      choose(choiceIndex);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      // A focused button already turns Enter/Space into a click; don't double it.
      if (event.target instanceof Element && event.target.closest('button')) return;
      event.preventDefault();
      primary();
    }
  };

  document.addEventListener('click', handleClick);
  document.addEventListener('keydown', handleKeydown);

  return function detachInput() {
    document.removeEventListener('click', handleClick);
    document.removeEventListener('keydown', handleKeydown);
  };
}
