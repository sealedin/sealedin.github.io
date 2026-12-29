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

  const usd = (value) => `${value >= 1 || value === 0 ? value.toFixed(2) : value.toFixed(4)} USD`;

  if (!/^[0-9a-f]{64}$/.test(token)) {
    flow?.remove();
    panel.replaceChildren(el('p', {}, 'This address names no key. Open the link you got with your key, or the one in the reply that refused a request for lack of credits: it ends in # and 64 characters.'));
    return;
  }
  if (flow) flow.dataset.topUp = token;
  // Another key's link opened in this tab is another page.
  window.addEventListener('hashchange', () => location.reload());

  function figure(label, value) {
    return el('div', { className: 'key-figure' }, el('span', {}, label), el('strong', {}, value));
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
        panel.replaceChildren(figure('Left', usd(balance.remaining_usd)), figure('Spent', usd(balance.spend_usd)), figure('Credited', usd(balance.max_budget_usd)));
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
