// The coins page: buy a key with a coin other than USDC on Solana. The payment service (pay.sealedin.ai, outside this repo
// and outside the enclave) gives an address per order and shows the key to the holder of the order's claim secret once the
// payment confirms. The secret stays in this browser's storage until the visitor starts over; the key is never stored here.
// On a key's page (data-top-up on the panel, set by key.js to the key's hash) an order adds its credit to that key instead.
(() => {
  const PAY = 'https://pay.sealedin.ai';
  const KEY_PAGE = 'https://sealedin.ai/key';
  const REPORTED = 'sealedin.reported-coin-order';
  const POLL_SECONDS = 20;
  const FIRST = ['xmr', 'btc', 'zec', 'ltc', 'eth', 'sol/sol', 'ton/gram', 'trx', 'bep20/bnb', 'trc20/usdt', 'erc20/usdt', 'erc20/usdc', 'bep20/usdt', 'base/usdc', 'sol/usdt', 'ton/usdt'];
  // The picker lists each chain's own coin and the stablecoins. The service takes the forwarder's other tokens too, by its API.
  const NATIVE = new Set(['btc', 'xmr', 'zec', 'ltc', 'eth', 'trx', 'sol/sol', 'ton/gram', 'bep20/bnb', 'avax-c/avax', 'polygon/pol', 'arbitrum/eth', 'base/eth', 'optimism/eth', 'linea/eth', 'monad/mon', 'bera/bera']);
  const STABLE = new Set(['usdt', 'usdt0', 'usdc', 'dai', 'pyusd', 'usdg', 'usd1', 'eurc', 'tusd', 'usdd', 'musd']);
  // What the picker says for a chain, the coins that are their chain's own (no network is named for them), and the logos in /assets/coins.
  const NETWORKS = { erc20: 'Ethereum', bep20: 'BNB Chain', trc20: 'Tron', sol: 'Solana', ton: 'TON', arbitrum: 'Arbitrum', base: 'Base', optimism: 'Optimism', polygon: 'Polygon', 'avax-c': 'Avalanche', linea: 'Linea', monad: 'Monad', bera: 'Berachain' };
  const HOME = new Set(['sol/sol', 'ton/gram', 'bep20/bnb', 'avax-c/avax', 'polygon/pol', 'monad/mon', 'bera/bera']);
  const LOGOS = new Set(['avax', 'bera', 'bnb', 'btc', 'dai', 'eth', 'eurc', 'ltc', 'mon', 'musd', 'pol', 'pyusd', 'sol', 'ton', 'trx', 'tusd', 'usdc', 'usdd', 'usdt', 'xmr', 'zec']);
  const LOGO_OF = { usdt0: 'usdt', gram: 'ton' };
  // Fuller names where the service gives only the symbol back.
  const NAMES = { usdt: 'Tether', usdc: 'USD Coin', trx: 'Tron', eth: 'Ethereum', avax: 'Avalanche', pol: 'Polygon' };
  const listed = (ticker) => NATIVE.has(ticker) || STABLE.has(ticker.split('/')[1]);
  const REQUEST = { credentials: 'omit', cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer' };

  const panel = document.getElementById('coins-flow');
  if (!panel) return;
  // The SHA-256 of the key this page tops up; the service takes it in place of the key, which never comes here.
  const TOP_UP = panel.dataset.topUp ?? null;
  if (TOP_UP !== null && !/^[0-9a-f]{64}$/.test(TOP_UP)) return;
  // A top-up waits under its key's hash, so it neither hides nor replaces an order for a new key.
  const STORE = TOP_UP ? `sealedin.coin-topup.${TOP_UP}` : 'sealedin.coin-order';
  // On the home page the same picker leads: USDC on Solana is handed to buy.js, which buys inside the enclave.
  const sealed = document.getElementById('buy-key');
  const SEALED = 'sealed';
  // The sealed route's smallest purchase, as the enclave's catalog states it once assets/catalog.js has read it.
  const sealedRange = () => {
    const stated = Number(window.sealedinLimits?.min_purchase_usd);
    return [Number.isFinite(stated) && stated > 0 ? stated : 5, Infinity];
  };
  const HEADING = panel.dataset.heading || 'h2';
  const QUIET = { preventScroll: Boolean(sealed) };
  let timer = null;
  let qrLibrary = null;

  // X checkout and confirmed paid-credit purchases, the same as in buy.js.
  const X_EVENTS = { begin_checkout: 'tw-rjb1j-rjwjl', purchase: 'tw-rjb1j-rjiky' };

  // Analytics get the event name and the amount, never the order, the address, the secret or the key. The transaction id is a hash of the order id, so it matches nothing at the payment service.
  function track(event, usd, extra = {}) {
    const item = { item_id: 'api_key_coin', item_name: 'API key, other coin', quantity: 1, price: usd };
    try {
      window.gtag?.('event', event, { items: [item], currency: 'USD', value: usd, ...extra });
    } catch {
      // Analytics never gets in the way of a payment.
    }
    try {
      if (X_EVENTS[event]) {
        const value = Number(usd);
        if (event === 'purchase' && (!Number.isFinite(value) || value <= 0)) return;
        const parameters = event === 'purchase'
          ? { value, currency: 'USD', conversion_id: extra.transaction_id }
          : {};
        window.twq?.('event', X_EVENTS[event], parameters);
      }
    } catch {
      // The same holds for the ad pixel.
    }
  }

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(props)) {
      if (name === 'on') node.addEventListener('click', value);
      else node[name] = value;
    }
    node.append(...children);
    return node;
  }

  const button = (text, on, primary = false) => el('button', { type: 'button', className: primary ? 'coins-btn coins-primary' : 'coins-btn', on }, text);

  function show(title, ...nodes) {
    clearTimeout(timer);
    const heading = el(HEADING, { tabIndex: -1, className: 'coins-title' }, title);
    panel.replaceChildren(heading, ...nodes);
    return heading;
  }

  function copyBlock(label, text) {
    const copy = el('button', { type: 'button' }, 'Copy');
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = 'Copied';
      } catch {
        copy.textContent = 'Select by hand';
      }
    });
    return el('div', { className: 'coins-block' }, el('div', { className: 'coins-bar' }, el('span', {}, label), copy), el('pre', {}, text));
  }

  async function request(path, options = {}) {
    const controller = new AbortController();
    const limit = setTimeout(() => controller.abort(), 30000);
    try {
      return await fetch(PAY + path, { ...REQUEST, ...options, signal: controller.signal });
    } finally {
      clearTimeout(limit);
    }
  }

  function load() {
    try {
      const order = JSON.parse(localStorage.getItem(STORE));
      return typeof order?.order === 'string' && typeof order?.claim === 'string' ? order : null;
    } catch {
      return null;
    }
  }

  function save(order) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ order: order.order, claim: order.claim }));
      return true;
    } catch {
      return false;
    }
  }

  function forget() {
    try {
      localStorage.removeItem(STORE);
    } catch {
      // Nothing was stored, then.
    }
  }

  function loadQrLibrary() {
    qrLibrary ??= new Promise((resolve) => {
      const script = el('script', { src: '/assets/qrcode.js' });
      script.addEventListener('load', () => resolve(true));
      script.addEventListener('error', () => resolve(false));
      document.head.append(script);
    });
    return qrLibrary;
  }

  function qrCode(text) {
    const code = qrcode(0, 'M');
    code.addData(text, 'Byte');
    code.make();
    const size = code.getModuleCount();
    const quiet = 4;
    let path = '';
    for (let row = 0; row < size; row++) {
      for (let column = 0; column < size; column++) {
        if (code.isDark(row, column)) path += `M${column + quiet} ${row + quiet}h1v1h-1z`;
      }
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${size + quiet * 2} ${size + quiet * 2}`);
    svg.setAttribute('class', 'coins-qr');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR code of the address. It carries the address only: enter the amount yourself.');
    svg.setAttribute('shape-rendering', 'crispEdges');
    const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', '#1A1714');
    svg.append(shape);
    return svg;
  }

  const rank = (ticker) => (FIRST.includes(ticker) ? FIRST.indexOf(ticker) : FIRST.length);

  // One row of the picker from a coin of the service: the symbol, a name with the network a token lives on, and a logo.
  function entryOf(coin) {
    const [chain, token] = coin.ticker.includes('/') ? coin.ticker.split('/') : [null, coin.ticker];
    const name = NAMES[token] || String(coin.name || token).replace(/\s*\([^)]*\)\s*$/, '');
    const network = chain && !HOME.has(coin.ticker) ? NETWORKS[chain] || chain : '';
    const icon = LOGO_OF[token] || token;
    return {
      value: coin.ticker,
      symbol: token.toUpperCase(),
      label: network ? `${name} (${network})` : name,
      icon: LOGOS.has(icon) ? icon : null,
      minimum: coin.minimum,
      popular: FIRST.includes(coin.ticker),
      words: `${token} ${name} ${network} ${coin.ticker}`.toLowerCase(),
    };
  }

  function logo(entry) {
    if (!entry.icon) return el('span', { className: 'coins-logo coins-logo-none', ariaHidden: 'true' }, entry.symbol.slice(0, 1));
    return el('img', { className: 'coins-logo', src: `/assets/coins/${entry.icon}.svg`, alt: '', width: 24, height: 24 });
  }

  // The coin picker: a button showing the chosen coin, and under it a search field over a list of logo, symbol and name.
  // The search field keeps the focus while the list is open; arrows move through the list, Enter chooses, Escape closes.
  function coinPicker(entries, onChange) {
    let current = entries[0];
    let shown = [];
    let active = -1;
    const face = el('span', { className: 'coins-pick-face' });
    const trigger = el('button', { type: 'button', id: 'coins-coin', className: 'coins-pick' }, face, el('span', { className: 'coins-chevron', ariaHidden: 'true' }));
    const search = el('input', { type: 'search', className: 'coins-search', placeholder: 'Search a coin or ticker', autocomplete: 'off', spellcheck: false });
    const heading = el('p', { className: 'coins-list-title' });
    const list = el('ul', { id: 'coins-list', className: 'coins-list' });
    const pop = el('div', { className: 'coins-pop', hidden: true }, search, heading, list);
    const box = el('div', { className: 'coins-picker' }, trigger, pop);
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    search.setAttribute('role', 'combobox');
    search.setAttribute('aria-label', 'Search a coin or ticker');
    search.setAttribute('aria-controls', 'coins-list');
    search.setAttribute('aria-expanded', 'true');
    list.setAttribute('role', 'listbox');

    const paint = () => face.replaceChildren(logo(current), el('span', { className: 'coins-symbol' }, current.symbol), el('span', { className: 'coins-name' }, current.label));

    function mark(index) {
      list.querySelector('.coins-active')?.classList.remove('coins-active');
      active = shown.length ? (index + shown.length) % shown.length : -1;
      const item = active < 0 ? null : list.querySelector(`#coins-option-${active}`);
      item?.classList.add('coins-active');
      item?.scrollIntoView({ block: 'nearest' });
      if (item) search.setAttribute('aria-activedescendant', item.id);
      else search.removeAttribute('aria-activedescendant');
    }

    function render() {
      const query = search.value.trim().toLowerCase();
      const popular = entries.filter((entry) => entry.popular);
      shown = query ? entries.filter((entry) => entry.words.includes(query)) : [...popular, ...entries.filter((entry) => !entry.popular)];
      heading.textContent = query ? (shown.length ? 'Search results' : 'No coin matches') : 'Popular coins';
      const rows = shown.map((entry, index) => {
        const item = el('li', { id: `coins-option-${index}`, className: 'coins-option' }, logo(entry), el('span', { className: 'coins-symbol' }, entry.symbol), el('span', { className: 'coins-name' }, entry.label));
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(entry === current));
        item.addEventListener('click', () => choose(entry));
        return item;
      });
      if (!query && popular.length < shown.length) {
        const rest = el('li', { className: 'coins-list-title' }, 'All coins');
        rest.setAttribute('role', 'presentation');
        rows.splice(popular.length, 0, rest);
      }
      list.replaceChildren(...rows);
      mark(query ? 0 : shown.indexOf(current));
    }

    function open() {
      pop.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      search.value = '';
      render();
      search.focus({ preventScroll: true });
    }

    function close(refocus) {
      if (pop.hidden) return;
      pop.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus) trigger.focus({ preventScroll: true });
    }

    function choose(entry) {
      current = entry;
      paint();
      close(true);
      onChange();
    }

    trigger.addEventListener('click', () => (pop.hidden ? open() : close(true)));
    search.addEventListener('input', render);
    search.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') mark(active + 1);
      else if (event.key === 'ArrowUp') mark(active - 1);
      else if (event.key === 'Enter' && shown[active]) choose(shown[active]);
      else if (event.key === 'Escape') close(true);
      else return;
      event.preventDefault();
    });
    // A press inside the list must not take the focus from the search field, or the list would close before the click lands.
    pop.addEventListener('mousedown', (event) => {
      if (event.target !== search) event.preventDefault();
    });
    box.addEventListener('focusout', (event) => {
      if (!box.contains(event.relatedTarget)) close(false);
    });
    paint();
    return { box, get entry() { return current; } };
  }

  async function chooseView() {
    const title = TOP_UP ? 'Top up this key' : 'Pick a coin';
    show(title, el('p', {}, 'Loading the list of coins.'));
    let list;
    try {
      const reply = await request('/pay/coins');
      list = reply.ok ? await reply.json() : null;
    } catch {
      list = null;
    }
    if (Array.isArray(list?.coins)) list.coins = list.coins.filter((coin) => typeof coin?.ticker === 'string' && listed(coin.ticker));
    if (sealed) {
      sealed.hidden = true;
      list = { ...list, coins: (Array.isArray(list?.coins) ? list.coins : []).filter((coin) => coin.ticker !== 'sol/usdc') };
    } else if (!Array.isArray(list?.coins) || list.coins.length === 0) {
      show('Not open yet', el('p', {}, 'Payments in other coins are not available right now. USDC on Solana works on the home page.'), button('Try again', () => chooseView()));
      return;
    }
    const coins = list.coins.toSorted((a, b) => rank(a.ticker) - rank(b.ticker) || a.ticker.localeCompare(b.ticker));
    const entries = coins.map(entryOf);
    // Monero leads; the sealed route comes right after it.
    if (sealed) entries.splice(entries.length && entries[0].value === 'xmr' ? 1 : 0, 0, { value: SEALED, symbol: 'USDC', label: 'Solana, sealed', icon: 'usdc', popular: true, words: 'usdc usd coin solana sealed' });
    const picker = coinPicker(entries, () => describe());
    const chosen = () => picker.entry.value;
    const coinRange = [Number(list.min_usd) || 5, Number(list.max_usd) || Infinity];
    const range = () => (chosen() === SEALED ? sealedRange() : coinRange);
    const amount = el('input', { id: 'coins-usd', value: '25', inputMode: 'decimal', autocomplete: 'off' });
    const amountLabel = el('label', { htmlFor: 'coins-usd' });
    const about = el('p', { className: 'coins-about', hidden: !sealed && !TOP_UP });
    // A top-up offers round sums; the field below still takes any amount.
    const presets = TOP_UP ? el('div', { className: 'coins-presets' }, ...[25, 50, 100, 300].map((sum) => button(String(sum), () => {
      amount.value = String(sum);
      markPreset();
    }))) : '';
    const markPreset = () => {
      if (presets) for (const preset of presets.children) preset.setAttribute('aria-pressed', String(preset.textContent === amount.value.trim()));
    };
    amount.addEventListener('input', markPreset);
    markPreset();
    const error = el('p', { className: 'coins-error', hidden: true });
    error.setAttribute('role', 'alert');
    const go = button('Continue', async () => {
      const usd = Number(amount.value);
      const [minUsd, maxUsd] = range();
      if (!(usd >= minUsd && usd <= maxUsd)) {
        error.textContent = Number.isFinite(maxUsd) ? `Choose ${minUsd} to ${maxUsd} USD.` : `Choose ${minUsd} USD or more.`;
        error.hidden = false;
        return;
      }
      error.hidden = true;
      if (chosen() === SEALED) {
        document.dispatchEvent(new CustomEvent('sealedin:buy-usdc', { detail: { amount: amount.value.trim() } }));
        return;
      }
      go.disabled = true;
      const failure = await orderView(chosen(), usd);
      if (!failure) return;
      // The coin and the amount stay as the visitor left them.
      error.textContent = failure;
      error.hidden = false;
      go.disabled = false;
    }, true);
    const least = el('p', { className: 'coins-least' });
    const describe = () => {
      const [minUsd] = range();
      least.hidden = chosen() === SEALED;
      least.textContent = `Smallest payment: ${picker.entry.minimum} ${picker.entry.symbol}. Less is lost.`;
      amountLabel.textContent = `Amount in USD, from ${minUsd}`;
      go.textContent = chosen() === SEALED ? 'Continue' : 'Get the address';
      if (chosen() === SEALED) about.replaceChildren('The key is made inside the enclave: no operator sees it. You pay from a Solana wallet, by QR or wallet link.');
      else if (TOP_UP) about.replaceChildren('The credit is added to this key; the key stays the same. The coin goes through PayGate.to and a service we run outside the enclave, which is told the hash in this page\'s address, never the key. ', el('a', { href: '/coins' }, 'Read before you pay'), '.');
      else about.replaceChildren('This coin goes through PayGate.to and a service we run outside the enclave, so we see a key bought this way. One order buys one new key. ', el('a', { href: '/coins' }, 'Read before you pay'), '.');
    };
    describe();
    show(title, el('label', { htmlFor: 'coins-coin' }, 'Coin'), picker.box, least, about, amountLabel, presets, amount, error, el('div', { className: 'coins-actions' }, go));
  }

  // Shows the payment view, or returns the words that say why there is no order.
  async function orderView(ticker, usd) {
    let order = null;
    let words = 'We could not get an address. Nothing was charged.';
    try {
      const reply = await request('/pay/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(TOP_UP ? { ticker, usd, top_up: TOP_UP } : { ticker, usd }) });
      if (reply.status === 201) order = await reply.json();
      else if (reply.status === 429) words = 'Too many orders right now. Try again in a minute.';
      else if (reply.status === 400) {
        // The service says why, for one: the amount is under the smallest payment this coin's forwarder takes.
        const said = (await reply.json())?.error;
        if (typeof said === 'string' && said) words = `Not possible: ${said}.`;
      }
    } catch {
      // The words above hold.
    }
    if (typeof order?.address !== 'string' || typeof order?.claim !== 'string') {
      return words;
    }
    if (!save(order)) {
      return TOP_UP
        ? 'This browser does not let the page keep the order, so it could not show when the payment arrives. Allow storage for this site, or use another browser.'
        : 'This browser does not let the page keep the secret that reads the key, so paying here would lose it. Allow storage for this site, or use another browser.';
    }
    track('begin_checkout', order.usd);
    await payView(order, order.claim);
    return '';
  }

  // What a ticker of the service is in words: the coin, and for a token the network it must be sent on.
  function coinWords(ticker) {
    const [chain, token] = ticker.includes('/') ? ticker.split('/') : [null, ticker];
    const symbol = token.toUpperCase();
    return chain ? `${symbol} on the ${NETWORKS[chain] || chain} network` : symbol;
  }

  async function payView(order, claim) {
    const status = el('p', { className: 'coins-status' }, 'Waiting for the payment. This page checks by itself.');
    const until = new Date(order.expires_at);
    const price = Number.isNaN(until.getTime()) ? '' : ` This price holds until ${until.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}; a later payment is priced when it arrives.`;
    const nodes = [
      el('p', {}, `Send ${order.amount} ${order.ticker} for ${order.usd} USD of credit, in one payment.${price}`),
      el('p', { className: 'coins-warning' }, `Send only ${coinWords(order.ticker)} to this address. Another coin or another network is not credited and is lost.`),
      copyBlock('Amount', order.amount),
      copyBlock(`Address, ${order.ticker}`, order.address),
    ];
    if (await loadQrLibrary()) nodes.push(qrCode(order.address));
    nodes.push(status, el('p', {}, 'Leave this page open or come back to it in this browser. Starting over forgets this order: a payment already sent to it would then need support to find it.'), el('div', { className: 'coins-actions' }, button('Start over', () => {
      forget();
      chooseView();
    })));
    show('Send the payment', ...nodes).focus({ preventScroll: true });
    poll(order.order, claim, status);
  }

  function poll(id, claim, status) {
    timer = setTimeout(async () => {
      let order = null;
      try {
        const reply = await request(`/pay/orders/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${claim}` } });
        if (reply.ok) order = await reply.json();
        else if (reply.status === 404) status.textContent = 'The service no longer knows this order. If you paid, write to support with the address above.';
      } catch {
        // The next round tries again.
      }
      if (order?.status === 'paid') keyView(order);
      else poll(id, claim, status);
    }, POLL_SECONDS * 1000);
  }

  async function reportOnce(order) {
    try {
      if (localStorage.getItem(REPORTED) === order.order) return;
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`sealedin-ga-coin-order-v1 ${order.order}`));
      const id = Array.from(new Uint8Array(digest).slice(0, 12), (byte) => byte.toString(16).padStart(2, '0')).join('');
      if (localStorage.getItem(REPORTED) === order.order) return;
      localStorage.setItem(REPORTED, order.order);
      track('purchase', Number(order.credited_usd) || 0, { transaction_id: id });
    } catch {
      // Without storage a repeat cannot be ruled out, so nothing is sent.
    }
  }

  // The page of a key: its balance and its top-ups, under the SHA-256 of the key, which is computed here and sent nowhere.
  async function keyPage(key) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    return `${KEY_PAGE}#${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  }

  function toppedUpView(order) {
    const credited = Number(order.credited_usd) || 0;
    forget();
    const again = el('div', { className: 'coins-actions' }, button('Top up again', () => chooseView()));
    if (!credited) {
      show('Paid, not credited', el('p', {}, 'The payment arrived, but nothing was added: it was too small to credit, or the key is gone. Write to support with the address you paid.'), again).focus(QUIET);
      return;
    }
    reportOnce(order);
    show('Top-up confirmed', el('p', {}, `${order.credited_usd} USD of credit added to this key. The key stays the same.`), again).focus(QUIET);
    document.dispatchEvent(new CustomEvent('sealedin:topped-up'));
  }

  async function keyView(order) {
    if (order.top_up) {
      toppedUpView(order);
      return;
    }
    const again = el('div', { className: 'coins-actions' }, button('Buy another key', () => {
      forget();
      chooseView();
    }));
    if (!order.key) {
      show('Paid, key not shown', el('p', {}, 'The payment arrived, but there is no key to show: it was too small to credit, or the key is no longer kept here. Write to support with the address you paid.'), again).focus(QUIET);
      return;
    }
    reportOnce(order);
    const nodes = [el('p', {}, `Paid: ${order.credited_usd} USD of credit. Save the key now. It stays readable from this browser for 7 days, then never again.`), copyBlock('Key', order.key)];
    try {
      nodes.push(el('p', {}, 'Save this link too. It shows what the key has left and tops the same key up, without the key:'), copyBlock('Key page', await keyPage(order.key)));
    } catch {
      // Without the browser's hashing there is no link to show; the key works all the same.
    }
    show('Your key', ...nodes, again).focus(QUIET);
  }

  async function resume(stored) {
    show('Your order', el('p', {}, 'Loading your order.'));
    try {
      const reply = await request(`/pay/orders/${encodeURIComponent(stored.order)}`, { headers: { Authorization: `Bearer ${stored.claim}` } });
      if (reply.ok) {
        const order = await reply.json();
        if (order.status === 'paid') keyView(order);
        else await payView(order, stored.claim);
        return;
      }
      if (reply.status === 404) {
        forget();
        await chooseView();
        return;
      }
    } catch {
      // Shown below.
    }
    show('Your order', el('p', {}, 'We could not load your order. It is still kept in this browser.'), el('div', { className: 'coins-actions' }, button('Try again', () => resume(stored), true)));
  }

  const stored = load();
  if (stored) resume(stored);
  else chooseView();
})();
