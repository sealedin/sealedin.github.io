/* Progressive enhancement only. No requests, storage, identifiers or API keys. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const steps = [...document.querySelectorAll('.route-step')];
  const panels = [...document.querySelectorAll('.route-panel')];
  const play = document.querySelector('.play-route');
  const map = document.querySelector('.route-map');
  let timer = null;
  function stop() {
    if (timer !== null) window.clearTimeout(timer);
    timer = null;
    if (play) play.textContent = 'Play walkthrough';
    if (map) map.classList.remove('playing');
  }
  function select(index) {
    steps.forEach((step, i) => step.setAttribute('aria-pressed', String(i === index)));
    panels.forEach((panel, i) => {
      panel.hidden = i !== index;
      panel.classList.toggle('entering', i === index && !reduced.matches);
    });
  }
  steps.forEach((step, i) => step.addEventListener('click', () => { stop(); select(i); }));
  if (play && steps.length) {
    play.hidden = reduced.matches;
    play.addEventListener('click', () => {
      if (timer !== null) { stop(); return; }
      play.textContent = 'Stop walkthrough';
      map.classList.add('playing');
      select(0);
      let i = 0;
      const advance = () => {
        i += 1;
        if (i >= steps.length) { stop(); return; }
        select(i);
        timer = window.setTimeout(advance, 3500);
      };
      timer = window.setTimeout(advance, 3500);
    });
    reduced.addEventListener('change', () => { stop(); play.hidden = reduced.matches; });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  const progress = document.querySelector('#reading-progress');
  const article = document.querySelector('[itemprop="articleBody"]');
  const headings = article ? [...article.querySelectorAll('h2[id]')].filter(h => h.id !== 'explainer-title') : [];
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
  if (navigator.clipboard && window.isSecureContext) document.querySelectorAll('.article-body pre').forEach(pre => {
    const bar = document.createElement('div'); bar.className = 'code-tools';
    const button = document.createElement('button'); button.type = 'button'; button.className = 'copy-code'; button.textContent = 'Copy code';
    bar.append(button); pre.before(bar);
    button.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(pre.textContent); button.textContent = 'Copied'; }
      catch { button.textContent = 'Select and copy the code below'; }
      window.setTimeout(() => { button.textContent = 'Copy code'; }, 2500);
    });
  });
})();
