---
name: sealedin-attested-llm
description: Connects an agent to SealedIn's private OpenAI- and Anthropic-compatible API using an existing key and a bounded request. Covers model selection, streaming, errors and optional x402 purchase with an authorized Solana wallet. Prompts are processed in confidential compute; verification boundaries are documented in the trust model.
---

# SealedIn: attested LLM calls, paid over x402

Version 2. Canonical copy: https://sealedin.ai/skill.md. Beta: some things may not work as described yet.

## Start with an existing key

If the owner already has a key, do not buy another. Read https://sealedin.ai/agents.md, select an exact current ID from GET /v1/catalog, check access with authenticated GET /v1/models, and make one bounded request within the owner's authorized spending limit. OpenAI SDK base URL is https://api.sealedin.ai/v1; Anthropic base URL is https://api.sealedin.ai. Read the key from a secret store or SEALEDIN_KEY, never from a URL or public page.

Streaming, tools, structured output, retries and code examples: https://sealedin.ai/agents.md. Optional features depend on the selected upstream. A class can fail over to a different variant before the response starts; use the response model field to identify the answering upstream. A normal SDK request does not verify attestation automatically.

The wallet and purchase steps below apply only when buying or topping up credit. They do not apply to a caller who already has a funded key.

## Requires for purchase

- A Solana wallet that can sign an x402 V2 `exact` payment, holding USDC. The gateway pays the network fee, so the wallet needs no SOL.
- A spend limit set by the wallet's owner.

## Limits the owner sets

The amount to spend and the allowed models come from the owner. If none were given, stop and ask. A purchase is <!-- catalog:limit-min-purchase -->5<!-- /catalog:limit-min-purchase --> USD or more and is not refundable, not withdrawable and not transferable. A price above the owner's limit is a stop, not a reason to look for a workaround.

## Steps

Base URL: https://api.sealedin.ai

1. Check the gateway. `GET /v1/quote` returns an Intel-signed TDX quote and the enclave's `pubkey`. `GET /v1/tls` returns `spki_sha256`, signed by that key: compare it with the SHA-256 of the public key of the TLS certificate you are connected to. A mismatch is a stop: send no prompt and no payment.
2. Read the prices. `GET /v1/catalog` needs no key and is signed by the same `pubkey`. It lists `models` with prices per million tokens, and `pay_to`, `asset`, `networks` and `fee_payer`.
3. Ask for the challenge. `POST /v1/keys/buy` with `{"amount_usd": 20}` answers 402 with a `PAYMENT-REQUIRED` header, base64 JSON.
4. Compare the challenge with the catalog: `payTo`, `asset`, `network` and `extra.feePayer` must match, and `amount` (USDC base units, 6 decimals) must be within the owner's limit. A mismatch is a stop.
5. Pay. Build a version 0 transaction: compute unit limit, compute unit price, one SPL `TransferChecked` of exactly the amount to the treasury's USDC token account, one Memo with a random nonce. The fee payer from the challenge is the first signer and its signature stays empty; the wallet signs second. Repeat the request with the payment in the `PAYMENT-SIGNATURE` header, base64 JSON: `{"x402Version": 2, "resource": {"url": ...}, "accepted": <the challenge entry>, "payload": {"transaction": "<base64>"}}`.
6. Take the key from the 200 reply: `key`, `alias`, `max_budget_usd`, `models`, `transaction`. The key is a secret: never log it or put it in a URL.
7. Call a model with streaming:

```bash
curl -N https://api.sealedin.ai/v1/chat/completions \
  -H "Authorization: Bearer $SEALEDIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{"model": "chutes/zai-org/GLM-5.2-TEE", "stream": true, "messages": [{"role": "user", "content": "Say hello."}]}'
```

`POST /v1/messages` takes the Anthropic format with `x-api-key` and `anthropic-version: 2023-06-01`.

## Afterwards

- Balance: `GET /key/info` with the key as bearer shows its spend and budget. The purchase reply also carries `key_page`, `https://sealedin.ai/key#` and the SHA-256 of the key: a page that shows the balance and tops the same key up without the key. `GET /v1/balance?token=<that SHA-256>` returns `{max_budget_usd, spend_usd, remaining_usd}` and needs no key.
- Top-up: step 3 to 5 again with `Authorization: Bearer <key>` adds the amount to the same key.
- Lost key: `POST /v1/keys/recover` with `{"transaction", "payer", "timestamp", "signature"}` returns the same key. The wallet signs the bytes `sealedin-key-recover-v1`, one NUL, the 64 raw bytes of the transaction signature and the timestamp as 8 big-endian bytes.

## Errors

- 402 on the paid retry: `PAYMENT-RESPONSE.errorReason` names the reason. `settlement_pending` means the transaction left and may still land: do not pay again, recover it later.
- 409: the transaction is settled or in flight. Recover the key, do not pay again.
- 502 after payment: settled but no key yet. Recover it.
- 503: nothing was charged. Retry later.
- 422 `budget_exceeded` on a model call: the key has too few credits for the request's worst case. `error.top_up_url` is the key's page. Top up, lower `max_tokens` or shorten the prompt.

Routes and status codes: https://sealedin.ai/openapi.json

## Calling

Allow <!-- catalog:limit-call-minutes -->10<!-- /catalog:limit-call-minutes --> minutes per call. A model can reason for a minute or more before the first chunk. A client that gives up early may still be charged for the whole reply.

## Report a problem

info@sealedin.ai or https://github.com/sealedin/sealedin.github.io/issues. Never include a key or a prompt.

## What this does not establish

The checks show which code runs on the gateway and that TLS ends inside it. They do not show that a model's answer is correct, which weights ran, or what the upstream did with the prompt. Details: https://sealedin.ai/trust.md
