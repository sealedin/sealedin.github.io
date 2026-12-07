---
purpose: Conventions for agents working on the sealedin.ai static site
---

# sealedin.ai site

Plain HTML in `site/`, no build. 

## Rules

- A copy change goes into the HTML page and its `.md` twin together; `agents.html` and `agents.md` stay word for word the same; regenerate `llms-full.txt` by joining the twins.
- Same content for people and agents, nothing hidden for bots, no third-party scripts, styles or fonts, except the X conversion pixel (`rjb1j`) in the head of every page; its inline snippet is pinned by hash in the Content-Security-Policy, so changing the snippet means updating the hash. `assets/buy.js` and `assets/coins.js` also send the X conversion event `tw-rjb1j-rjwjl`, with no parameters, where they send `begin_checkout`. The second exception is Google Analytics 4 (`G-JYHPCD3WW9`): the Google tag in every head plus `assets/ga.js`, with `view_item`, `begin_checkout` and `purchase` sent from `assets/buy.js`, and `begin_checkout` and `purchase` from `assets/coins.js` (item `api_key_coin`; the transaction id is a hash of the order id). `assets/ga.js` also configures Google Ads (`AW-18580038798`) on the same tag, so the `purchase` event is the Ads conversion; the Content-Security-Policy of every page lists the Ads hosts. Events carry amounts and item names only, never the code, the key, a transaction signature or a payment reference. On `bonus.html`, `assets/bonus.js` must stay the first script in the head: the bonus service (`bonus.sealedin.ai`, outside this repo) returns the visitor with `#result=...&key=...`, and the script removes the fragment before any tag reads the address. It sends `bonus_start`, `sign_up` (method `x`) and `bonus_refused` (reason) to Google Analytics, never the key.
- The home page's first step holds the coin picker of `assets/coins.js` (the same script as `coins.html`, on `#coins-flow`). Monero leads the list; the next choice, USDC on Solana, hands the amount to `assets/buy.js` through the `sealedin:buy-usdc` event and is bought inside the enclave; every other coin is an order at the payment service (`pay.sealedin.ai`, outside this repo and outside the enclave), whose keys the operator sees, which the page must say next to the choice. If that service does not answer, the picker still offers USDC on Solana. The picker is a button with a search field over a list of logo, symbol and name, written for this site. Its logos are local files in `assets/coins/` from web3icons (MIT, licence in that folder); a coin without a file there shows its first letter. A new logo means a file there and its name in `LOGOS` in `assets/coins.js`.
- No em-dashes, no hard-wrapped prose.
- Commit as `agent@sealedin.ai` on `main`, hooks on, no attribution trailers. A push to `main` publishes the site.
