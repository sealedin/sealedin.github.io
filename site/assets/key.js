// The page of one key: what it has left, and a top-up of the same key. The address carries the SHA-256 of the key after
// the #, which a browser sends to no server; this script hands it to the enclave for the balance and, through coins.js,
// to the payment service for a top-up. The key itself never comes to this page. It must run before coins.js.
(() => {
  const API = 'https://api.sealedin.ai';
  const panel = document.getElementById('key-balance');
  if (!panel) return;
  const flow = document.getElementById('coins-flow');
  const token = location.hash.slice(1);

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props);
    node.append(...children);
    return node;
  }

  // Small sums keep four places, so a key that is nearly empty does not read as empty.
  const sum = (value) => (value >= 1 || value === 0 ? value.toFixed(2) : value.toFixed(4));
  // Under this much left, in USD, a request may already be refused: the gateway holds the worst case of each one.
  const LOW = 1;

  if (!/^[0-9a-f]{64}$/.test(token)) {
    flow?.remove();
    panel.replaceChildren(el('p', {}, 'This address names no key. Open the link you got with your key, or the one in the reply that refused a request for lack of credits: it ends in # and 64 characters.'));
    return;
  }
  if (flow) flow.dataset.topUp = token;

  const print = document.getElementById('key-print');
  if (print) {
    const copy = el('button', { type: 'button', className: 'key-copy' }, 'Copy link');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Copy failed';
      }
    });
    print.replaceChildren(el('span', { className: 'key-label' }, 'SHA-256 of the key'), el('div', { className: 'key-print-row' }, el('code', { title: token }, `${token.slice(0, 8)}…${token.slice(-8)}`), copy));
    print.hidden = false;
  }
  // Another key's link opened in this tab is another page.
  window.addEventListener('hashchange', () => location.reload());

  function figure(label, value) {
    return el('div', { className: 'key-figure' }, el('span', { className: 'key-label' }, label), el('strong', {}, value, el('small', {}, ' USD')));
  }

  function balanceView({ remaining_usd: left, spend_usd: spent, max_budget_usd: credited }) {
    const share = credited > 0 ? Math.min(100, Math.max(0, (spent / credited) * 100)) : 0;
    const bar = el('div', { className: 'key-bar' }, el('div', {}));
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${sum(spent)} of ${sum(credited)} USD spent`);
    // A sliver stays for what is left, so the bar never reads as fully spent while credit remains.
    bar.firstChild.style.width = `${left > 0 ? Math.min(share, 99.4) : share}%`;
    const parts = [
      el('div', {}, el('span', { className: 'key-label' }, 'Left on this key'), el('div', { className: 'key-left' }, el('strong', {}, sum(left)), el('span', {}, 'USD'))),
      el('div', {}, bar, el('div', { className: 'key-bar-words' }, el('span', {}, `${share.toFixed(share > 99 && share < 100 ? 2 : 0)}% spent`), el('span', {}, `${sum(spent)} of ${sum(credited)} USD`))),
      el('div', { className: 'key-figures' }, figure('Spent', sum(spent)), figure('Credited', sum(credited))),
    ];
    if (left < LOW) parts.push(el('p', { className: 'key-low' }, el('strong', {}, 'Requests may be refused.'), ' The gateway holds the worst case of each request, and what is left may not cover it. A top-up adds credit to this same key, so nothing changes in your client.'));
    panel.replaceChildren(...parts);
  }

  async function read() {
    const again = el('button', { type: 'button', className: 'coins-btn' }, 'Try again');
    again.addEventListener('click', read);
    try {
      const reply = await fetch(`${API}/v1/balance?token=${token}`, { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' });
      if (reply.status === 404) {
        if (flow) flow.hidden = true;
        panel.replaceChildren(el('p', {}, 'No key answers to this address, or the key is blocked.'));
        return;
      }
      const balance = reply.ok ? await reply.json() : null;
      if (Number.isFinite(balance?.remaining_usd) && Number.isFinite(balance?.spend_usd) && Number.isFinite(balance?.max_budget_usd)) {
        balanceView(balance);
        return;
      }
    } catch {
      // Shown below.
    }
    panel.replaceChildren(el('p', {}, 'The balance could not be read right now. A top-up below still reaches this key.'), again);
  }

  read();
  document.addEventListener('sealedin:topped-up', read);
})();
