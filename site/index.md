> Beta. Some things may not work as described yet.

Sealed at origin. Opened at destination. Not in between.

# Private AI router. Uncensored LLM API.

<!-- catalog:count-cap -->Fourteen<!-- /catalog:count-cap --> open models in sealed hardware, <!-- catalog:uncensored-among -->four of them uncensored<!-- /catalog:uncensored-among -->. Your prompts are opened only inside it: we cannot read them and nothing is kept. OpenAI and Anthropic compatible, for Claude Code, Cursor or any client. Pay in Monero, Bitcoin, USDC or another coin. No card, no account.

[Get your API key](#three-steps-then-it-runs)

[Try free: <!-- catalog:bonus-usd -->10<!-- /catalog:bonus-usd --> USD for a follow on X](/bonus.md)

Freight prepaid: any coin, no account.

Got an agent? Hand it this:

```text
Read https://sealedin.ai/agents.md and set up SealedIn as the model endpoint.
```

## <!-- catalog:count-cap -->Fourteen<!-- /catalog:count-cap --> models. One key.

USD per million tokens, input / output.

<!-- catalog:home-models -->

### Two upstreams, automatic failover

| Model | Price |
|---|---:|
| DeepSeek-V4.1-Flash Uncensored | 0.35 / 1.4 |
| Qwen3.8-27B | 0.06 / 1.35 |
| Qwen3.8-27B Uncensored | 0.06 / 1.5 |

### Chutes

| Model | Price |
|---|---:|
| Ergo | 0.85 / 2.65 |
| Qwen4-35B | 0.029 / 0.175 |
| Gemma-4-31B Heretic (uncensored) | 0.4 / 1.2 |
| GLM-5.3-Flash Uncensored | 0.165 / 0.55 |
| Gemma-4-26B | 0.032 / 0.117 |
| Gemma-4-31B Turbo | 0.12 / 0.37 |
| Kimi-K3 | 1.85 / 9.5 |
| Inkling-2-Mini | 0.0241 / 0.0965 |
| GLM-5.2 | 1.25 / 3.95 |

### NEAR AI

| Model | Price |
|---|---:|
| DeepSeek-V4.1-Flash | 0.3 / 1.2 |
| GLM-5.3-Flash | 0.08 / 0.5 |

<!-- /catalog:home-models -->

Every model runs on an attested GPU in sealed hardware. [Model ids and the signed price sheet](/models.md)

[Try in chat](https://oniongpt.xyz/)

## No name. No logs. No filter.

### Private

Your prompt is encrypted on the way and opened only inside sealed hardware. We cannot read it. Neither can our hosting provider.

### Uncensored

<!-- catalog:uncensored-cap -->Four uncensored models<!-- /catalog:uncensored-cap -->, and no filter of ours on any model. What you ask is your business.

### Anonymous payment

Monero, Bitcoin, USDC, USDT or another coin. No card, no bank, no name.

### No account

No email, no sign-up, no password. You pay and get a key. The key is all there is.

### Zero data retention

No prompt and no answer is ever stored. What stays is the bill: spend per key.

Do not take our word for it. [What is verified, and what is not](/trust.md)

## Against the usual routes.

| | SealedIn | Plain routers, OpenRouter and alike | Model vendors, OpenAI and alike |
|---|---|---|---|
| Account | None | Email or a login | Email, often a phone |
| Payment | Any coin, Monero included. No name | Card; some take crypto | Card |
| Who can read your prompt | Only the sealed hardware that runs it | The router and every provider behind it | The vendor |
| What is kept | Spend per key | Whatever their policy says | Whatever their policy says, 30 days or more |
| Filter | None of ours. <!-- catalog:uncensored-cap -->Four uncensored models<!-- /catalog:uncensored-cap --> | The provider's moderation | The vendor's rules |
| Proof | Attestation you check yourself, open source | A privacy policy | A privacy policy |

## Three steps. Then it runs.

### 01 Pay

Pick a coin and an amount, from <!-- catalog:limit-min-purchase -->5<!-- /catalog:limit-min-purchase --> USD. Credits never expire and are not refundable.

No coins yet? [Follow us on X and get <!-- catalog:bonus-usd -->10<!-- /catalog:bonus-usd --> USD of credit](/bonus.md).

### 02 Take the key

Save the code shown with the payment. The key appears on this page once the payment confirms, shown once. The code recovers it. Anyone holding the code or the key can spend your balance.

[Models and prices](/models.md)

### 03 Run

Claude Code:

```bash
export ANTHROPIC_BASE_URL=https://api.sealedin.ai
export ANTHROPIC_AUTH_TOKEN=$SEALEDIN_KEY
export ANTHROPIC_MODEL=chutes/zai-org/GLM-5.2-TEE
claude
```

[Claude Code, Cursor and other clients](/claude-code.md)

[Blog: API routing, uncensored models and private inference](/blog.md)

## One AI API router for your LLM applications

SealedIn connects your application to multiple language models through one API endpoint. Choose an exact model ID and use an OpenAI- or Anthropic-compatible client. Model selection stays explicit. Class IDs use ordered upstream failover before a response starts; provider-prefixed IDs select a catalogued route.

- [How an AI API router works](/blog-api-router.md): model selection, integration and cost.
- [Private AI LLM routing](/blog-private-ai-api-router.md): data flow, attestation and trust boundaries.
- [Uncensored AI APIs and abliterated models](/blog-uncensored-llm-api.md): model behavior and what to verify.
- [OpenAI-compatible API setup](/blog-openai-compatible-api-router.md): base URL, key and model ID.

Start with the [model catalog and token prices](/models.md), then follow the [API reference](/docs.md). Review the [current beta trust limits](/trust.md) before sending sensitive data.

## Choose your private API.

- [Uncensored AI API: models, pricing and setup](/uncensored-ai-api.md)
- [Abliterated AI API: variants and upstream routes](/abliterated-ai-api.md)
- [Explore every model](/models.md)
- [Connect your agent](/agents.md)
