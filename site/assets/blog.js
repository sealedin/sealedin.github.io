/* Progressive enhancement only. No requests, storage, identifiers or API keys. */
(() => {
  'use strict';
  const progress = document.querySelector('#reading-progress');
  const article = document.querySelector('[itemprop="articleBody"]');
  const headings = article ? [...article.querySelectorAll('h2[id]')].filter(h => !['explainer-title', 'lab-title'].includes(h.id)) : [];
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  let queued = false;
  function updateReading() {
    queued = false;
    if (!article || !progress) return;
    const rect = article.getBoundingClientRect();
    const available = rect.height - window.innerHeight;
    const value = available <= 0 ? (rect.top <= 0 ? 100 : 0) : Math.max(0, Math.min(100, (-rect.top / available) * 100));
    progress.value = value;
    progress.textContent = `${Math.round(value)}%`;
    let current = null;
    headings.forEach(h => { if (h.getBoundingClientRect().top <= window.innerHeight * .35) current = h.id; });
    links.forEach(a => {
      if (a.hash === `#${current}`) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function queueReading() { if (!queued) { queued = true; window.requestAnimationFrame(updateReading); } }
  window.addEventListener('scroll', queueReading, { passive: true });
  window.addEventListener('resize', queueReading);
  window.addEventListener('load', queueReading);
  if (document.fonts) document.fonts.ready.then(queueReading);
  updateReading();
  const spend = document.querySelector('#eval-spend');
  const accepted = document.querySelector('#eval-accepted');
  const cost = document.querySelector('#eval-cost');
  function calculate() {
    const amount = spend.valueAsNumber;
    const count = accepted.valueAsNumber;
    if (!spend.validity.valid || !accepted.validity.valid || !Number.isFinite(amount) || !Number.isFinite(count) || count < 1 || !Number.isInteger(count)) {
      cost.textContent = 'Enter a non-negative spend and at least one whole accepted result.';
      return;
    }
    const value = amount / count;
    cost.textContent = `${value > 0 && value < .01 ? '<$0.01' : '$' + value.toFixed(2)} per accepted result`;
  }
  if (spend && accepted && cost) { [spend, accepted].forEach(el => el.addEventListener('input', calculate)); calculate(); }
  if (navigator.clipboard && window.isSecureContext) document.querySelectorAll('.article-body pre:not(.stream-wire)').forEach(pre => {
    const bar = document.createElement('div'); bar.className = 'code-tools';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'copy-code'; button.textContent = 'Copy code';
    const label = document.createElement('span'); label.className = 'code-language'; label.textContent = pre.dataset.language || 'Code';
    bar.append(label, button); pre.before(bar);
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pre.textContent); button.textContent = 'Copied'; }
      catch { button.textContent = 'Select and copy the code below'; }
      window.setTimeout(() => { button.textContent = 'Copy code'; }, 2500);
    });
  });
})();
