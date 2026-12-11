/* An explanation of source-reviewed control flow, never a verifier or network client. */
(() => {
  'use strict';
  const flow = document.querySelector('[data-verification-flow]');
  if (!flow || !('IntersectionObserver' in window)) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const button = flow.querySelector('.motion-control');
  const label = flow.querySelector('.scenario-label');
  const explanation = flow.querySelector('.flow-explanation');
  const gate = flow.querySelector('.gate-state');
  const states = [
    ['request', 'Eligible target · 1 / 5', 'The request reaches the gateway over TLS. Credential and budget admission precede upstream invocation.', 'Await target selection'],
    ['evidence', 'Eligible target · 2 / 5', 'The egress obtains CPU and GPU evidence using a new nonce. No inference payload is sent in this evidence exchange.', 'Checking evidence'],
    ['verified', 'Eligible target · 3 / 5', 'The evidence, measured policy and key bindings pass. Take returns a target and a single-use invocation nonce.', 'Eligible target'],
    ['send', 'Eligible target · 4 / 5', 'EncryptRequest seals the payload to the verified instance key. The relay forwards ciphertext to that specific instance.', 'Encrypted payload sent'],
    ['reply', 'Eligible target · 5 / 5', 'The instance performs inference. The egress decrypts the reply and the gateway returns it over the client’s TLS connection.', 'Reply returned'],
    ['request', 'No eligible target · 1 / 4', 'A second request has reached the gateway. This scenario assumes that no other eligible upstream instance is available.', 'Await target selection'],
    ['evidence', 'No eligible target · 2 / 4', 'Evidence arrives for the candidate instance. The egress compares the claimed E2EE key with the quote’s REPORT_DATA binding.', 'Checking key binding'],
    ['reject', 'No eligible target · 3 / 4', 'The E2EE-key binding fails. The candidate is rejected; it is not admitted to the verified target set.', 'Key binding rejected'],
    ['blocked', 'No eligible target · 4 / 4', 'Take returns ErrNoAttestedInstance. EncryptRequest and send are not reached. The egress maps this condition to HTTP 503.', 'No upstream send']
  ];
  let index = 0, timer = null, visible = false, paused = false;
  function render() {
    const [step, scenario, text, status] = states[index];
    flow.dataset.step = step; label.textContent = scenario;
    explanation.textContent = text; gate.textContent = status;
  }
  function stop() { if (timer !== null) clearTimeout(timer); timer = null; flow.classList.remove('motion-running'); }
  function synchronize() {
    stop(); button.hidden = reduce.matches;
    if (reduce.matches) {
      flow.dataset.step = 'static'; label.textContent = 'Two execution paths';
      explanation.textContent = 'An eligible target allows encryption and forwarding. With no eligible target, the upstream send is not reached.';
      gate.textContent = 'Requires eligible target'; return;
    }
    if (!visible || paused || document.hidden) return;
    render(); flow.classList.add('motion-running');
    timer = setTimeout(() => { index = (index + 1) % states.length; synchronize(); }, 4200);
  }
  button.addEventListener('click', () => {
    paused = !paused; button.setAttribute('aria-pressed', String(paused));
    button.textContent = paused ? 'Resume animation' : 'Pause animation'; synchronize();
  });
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; synchronize(); }, {threshold: 0.15}).observe(flow);
  document.addEventListener('visibilitychange', synchronize);
  reduce.addEventListener('change', synchronize);
  synchronize();
})();
