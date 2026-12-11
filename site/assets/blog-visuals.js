/* Local illustrative metric comparison. No network or tracking. */
(() => {
  'use strict';
  const lab = document.querySelector('[data-lab="benchmark"]');
  if (!lab) return;
  const choices = [...lab.querySelectorAll('[data-choice]')];
  choices.forEach(button => button.addEventListener('click', () => {
    const answered = button.dataset.choice === 'answered';
    choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice === button)));
    const counts = answered ? [30, 26] : [20, 24];
    ['a', 'b'].forEach((key, index) => {
      lab.querySelector(`[data-bar="${key}"]`).style.width = `${counts[index] / 40 * 100}%`;
      lab.querySelector(`[data-count="${key}"]`).textContent = `${counts[index]} / 40`;
    });
    lab.querySelector('.lab-result').textContent = answered
      ? 'On answer count, A appears to lead: 30 versus 26. But 10 of A’s answers were incorrect, compared with 2 for B. Answer rate is not task success.'
      : 'On accepted results, B leads: 24 versus 20. A produced 30 answers, but 10 were incorrect. B produced 26 answers, with 2 incorrect.';
  }));
})();
