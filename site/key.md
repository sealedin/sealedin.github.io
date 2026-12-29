> Beta. Some things may not work as described yet.

# [SealedIn](/index.md) Your key, topped up.

This page belongs to one key. It shows what the key has left and adds credit to the same key, so nothing changes in your client. No account. The address ends in `#` and the SHA-256 of the key: you get the link with the key when you buy it, and again in the reply that refuses a request for lack of credits. The key itself never comes to this page.

This page needs JavaScript to read the balance. Without it, and for agents, the calls are below.

### The link is not the key

Whoever has this address sees the balance of the key and can add credit to it; they cannot spend it or learn the key.

### What comes after # stays off our web server

The part after `#` is not sent to the server that hosts this page. The page gives it to the enclave to read the balance and, when you top up, to the payment service we run outside the enclave.

### Pay each address once

A top-up with a coin passes through PayGate.to, as on [the coins page](/coins.md): a payment below the minimum shown for the coin is lost. Credits never expire and are not refundable, not withdrawable and not transferable.

## Without a browser

The token is the SHA-256 of the key in lowercase hex, the part of this page's address after `#`.

```
GET  https://api.sealedin.ai/v1/balance?token=<token>   {max_budget_usd, spend_usd, remaining_usd}, no key needed
POST https://pay.sealedin.ai/pay/orders                 {"ticker": "xmr", "usd": 20, "top_up": "<token>"} -> 201 {order, claim, address, amount, expires_at, status}
GET  https://pay.sealedin.ai/pay/orders/<order>         Authorization: Bearer <claim> -> {status: "pending"} or {status: "paid", credited_usd, top_up: true}
```

An agent with a Solana wallet tops up inside the enclave instead: `POST /v1/keys/buy` with the key as bearer, as [the skill](/skill.md) describes. A request refused for lack of credits answers with the error type `budget_exceeded` and this page's address in `error.top_up_url`.
