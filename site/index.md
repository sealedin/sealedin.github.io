> Beta. Some things may not work as described yet.

Sealed at origin. Opened at destination. Not in between.

# Private AI router. Uncensored LLM API.

Ten open models in sealed hardware, five of them uncensored. Your prompts are opened only inside it: we cannot read them and nothing is kept. OpenAI and Anthropic compatible, for Claude Code, Cursor or any client. Pay in Monero, Bitcoin, USDC or another coin. No card, no account.

[Get your API key](#three-steps-then-it-runs)

[Try free: 10 USD for a follow on X](/bonus.md)

Freight prepaid: any coin, no account.

Got an agent? Hand it this:

```text
Read https://sealedin.ai/agents.md and set up SealedIn as the model endpoint.
```

## Ten models. One key.

USD per million tokens, input / output.

### Standard

| Model | Price |
|---|---:|
| GLM-5.2 | 1.25 / 3.95 |
| Kimi-K3 | 1.85 / 9.5 |
| DeepSeek-V4-Flash | 0.44 / 1.32 |
| Qwen3.5-397B | 0.45 / 3 |
| Qwen3.8-27B | 0.039 / 1.25 |

### Uncensored

| Model | Price |
|---|---:|
| GLM-5.3-Flash Uncensored | 0.12 / 0.45 |
| DeepSeek-V4.1-Flash Uncensored | 0.25 / 1.07 |
| Qwen3.8-27B Uncensored | 0.039 / 1.25 |
| Inkling-2-Mini Uncensored | 0.1 / 0.4 |
| Gemma-4-31B Heretic | 0.12 / 0.37 |

Every model runs on an attested GPU in sealed hardware. [Model ids and the signed price sheet](/models.md)

[Try in chat](https://oniongpt.xyz/)

## No name. No logs. No filter.

### Private

Your prompt is encrypted on the way and opened only inside sealed hardware. We cannot read it. Neither can our hosting provider.

### Uncensored

Five uncensored models, and no filter of ours on any of the ten. What you ask is your business.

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
| Filter | None of ours. Five uncensored models | The provider's moderation | The vendor's rules |
| Proof | Attestation you check yourself, open source | A privacy policy | A privacy policy |

## Three steps. Then it runs.

### 01 Pay

Pick a coin and an amount, from 5 USD. Credits never expire and are not refundable.

No coins yet? [Follow us on X and get 10 USD of credit](/bonus.md).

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

SealedIn connects your application to multiple language models through one API endpoint. Choose an exact model ID and use an OpenAI- or Anthropic-compatible client. Model selection stays explicit: a shared endpoint does not imply automatic fallback or task-based routing.

- [How an AI API router works](/blog-api-router.md): model selection, integration and cost.
- [Private AI LLM routing](/blog-private-ai-api-router.md): data flow, attestation and trust boundaries.
- [Uncensored AI APIs and abliterated models](/blog-uncensored-llm-api.md): model behavior and what to verify.
- [OpenAI-compatible API setup](/blog-openai-compatible-api-router.md): base URL, key and model ID.

Start with the [model catalog and token prices](/models.md), then follow the [API reference](/docs.md). Review the [current beta trust limits](/trust.md) before sending sensitive data.
