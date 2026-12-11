/* Content-specific teaching tools. All examples run locally; no API calls or tracking. */
(() => {
  'use strict';
  const lab = document.querySelector('[data-lab]');
  if (!lab) return;
  const result = lab.querySelector('.lab-result');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const choices = [...lab.querySelectorAll('[data-choice]')];
  const selected = value => choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.choice === value)));
  const messages = {
    chat: 'Chat: test continuity and instruction following before selecting a catalog model ID.',
    code: 'Code: use isolated, task-specific tests. Keep model selection and any fallback explicit in your application.',
    extract: 'Extraction: validate the output schema and compare every field with the source. A valid JSON response can still be wrong.',
    'open-unreviewed': 'Fewer refusals say nothing about who can read the prompt. Inspect logging, retention and the full inference path.',
    'open-reviewed': 'Fewer refusals and a reviewed data path still do not establish factual accuracy. Test task capability separately.',
    'restricted-unreviewed': 'More restrictive answers do not establish confidentiality. Response behavior and data access are different questions.',
    'restricted-reviewed': 'A reviewed data path can host a restrictive model. Decide whether its behavior fits your legitimate workload.'
  };
  if (lab.dataset.lab === 'router') choices.forEach(button => button.addEventListener('click', () => {
    const value = button.dataset.choice; selected(value); result.textContent = messages[value];
    lab.querySelectorAll('[data-branch]').forEach(path => path.classList.toggle('selected', path.dataset.branch === value));
    lab.querySelectorAll('[data-node]').forEach(node => node.classList.toggle('selected', node.dataset.node === value));
    const scene = lab.querySelector('.routing-scene'); scene.classList.remove('is-routing');
    window.requestAnimationFrame(() => { if (!reduce.matches) scene.classList.add('is-routing'); });
  }));
  if (lab.dataset.lab === 'matrix') choices.forEach(button => button.addEventListener('click', () => {
    selected(button.dataset.choice); result.textContent = messages[button.dataset.choice];
  }));
  if (lab.dataset.lab === 'benchmark') choices.forEach(button => button.addEventListener('click', () => {
    const answered = button.dataset.choice === 'answered'; selected(button.dataset.choice);
    const counts = answered ? [30,26] : [20,24];
    ['a','b'].forEach((key,i) => {
      lab.querySelector(`[data-bar="${key}"]`).style.width = `${counts[i] / 40 * 100}%`;
      lab.querySelector(`[data-count="${key}"]`).textContent = `${counts[i]} / 40`;
    });
    result.textContent = answered ? 'On answer count, A appears to lead: 30 versus 26. But 10 of A’s answers were incorrect, compared with 2 for B. Answer rate is not task success.' : 'On accepted results, B leads: 24 versus 20. A produced 30 answers, but 10 were incorrect. B produced 26 answers, with 2 incorrect.';
  }));
  if (lab.dataset.lab === 'privacy') {
    const copies = [...lab.querySelectorAll('[data-copy]')];
    copies.forEach(input => input.addEventListener('change', () => {
      copies.forEach(control => {
        const edge = lab.querySelector(`[data-edge="${control.dataset.copy}"]`); edge.classList.toggle('exposed', control.checked);
        edge.querySelector('span').textContent = control.checked ? 'Prompt copy outside the inference boundary' : control.dataset.copy === 'logs' ? 'No prompt copy selected' : 'No onward disclosure selected';
      });
      const count = copies.filter(control => control.checked).length;
      result.textContent = count ? `${count} application-side ${count === 1 ? 'copy needs' : 'copies need'} a separate review. Control retention and recipients; inference attestation does not cover these destinations.` : 'The application, gateway and upstream each need review. The highlighted inference boundary does not include your logs or tools.';
    }));
  }
  if (lab.dataset.lab === 'verify') {
    const checks = [...lab.querySelectorAll('[data-proof]')]; const stamp = lab.querySelector('.verification-stamp');
    function decision(tested) {
      const passed = checks.every(input => input.checked);
      stamp.classList.toggle('allowed', passed); stamp.querySelector('span').textContent = passed ? 'PASS' : 'HOLD';
      stamp.querySelector('small').textContent = passed ? 'SIMULATION ONLY' : 'CHECK EVIDENCE';
      stamp.classList.remove('tested');
      if (tested && !reduce.matches) window.requestAnimationFrame(() => stamp.classList.add('tested'));
      result.textContent = passed ? 'PASS in this simulation: all selected conditions are true. This does not verify a real service. Use the documented verification procedure before sending real data.' : 'HOLD: all three checks must pass. Real verification also requires the current documented procedure and hardware trust assumptions.';
    }
    checks.forEach(input => input.addEventListener('change', () => decision(false)));
    lab.querySelector('.verify-test').addEventListener('click', () => decision(true));
  }
  if (lab.dataset.lab === 'stream') {
    const play = lab.querySelector('.stream-play'); const wire = lab.querySelector('.stream-wire'); const answer = lab.querySelector('.stream-answer'); const status = lab.querySelector('.terminal-status');
    const chunks = ['One ', 'endpoint. ', 'Your model choice.']; let timer = null; let index = 0;
    const event = chunk => 'data: ' + JSON.stringify({choices:[{delta:{content:chunk}}]});
    const full = () => { wire.textContent = chunks.map(event).join('\n') + '\ndata: [DONE]'; answer.textContent = chunks.join(''); };
    function stop() { if (timer !== null) window.clearTimeout(timer); timer = null; lab.classList.remove('streaming'); play.textContent = 'Replay sample stream'; }
    function finish() { stop(); full(); status.textContent = 'COMPLETE'; result.textContent = 'Sample complete: three content deltas assembled into one answer. No API request was sent.'; }
    function tick() {
      if (index >= chunks.length) { finish(); return; }
      wire.textContent += (index ? '\n' : '') + event(chunks[index]); answer.textContent += chunks[index]; index += 1;
      timer = window.setTimeout(tick, 1100);
    }
    play.hidden = false;
    play.addEventListener('click', () => {
      if (timer !== null) { stop(); status.textContent = 'STOPPED'; result.textContent = 'Sample stopped. Replay to start again.'; return; }
      if (reduce.matches) { finish(); return; }
      wire.textContent = ''; answer.textContent = ''; index = 0; status.textContent = 'RECEIVING'; lab.classList.add('streaming'); play.textContent = 'Stop sample stream'; result.textContent = 'Receiving illustrative chunks locally. No API request is being sent.'; tick();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden && timer !== null) { stop(); status.textContent = 'STOPPED'; } });
    reduce.addEventListener('change', () => { if (reduce.matches && timer !== null) finish(); });
  }
})();
