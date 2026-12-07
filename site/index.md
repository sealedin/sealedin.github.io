> Beta. Some things may not work as described yet.

Sealed at origin. Opened at destination. Not in between.

# Private, uncensored LLMs. One endpoint.

Ten open models in sealed hardware, five of them uncensored. Your prompts are opened only inside it: we cannot read them and nothing is kept. OpenAI and Anthropic compatible, for Claude Code, Cursor or any client. Pay in Monero, Bitcoin, USDC or another coin. No card, no account.

[Get your API key](#three-steps-then-it-runs)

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

Pick a coin and an amount. USDC on Solana is the sealed route, from 5 USD, and the key is made inside the enclave, where no operator sees it. Any other coin, Bitcoin, Monero and USDT among them, starts at 5 USD and goes through PayGate.to and a service we run outside the enclave, so we see a key bought that way: [read before you pay](/coins.md). Credits never expire. They are not refundable, not withdrawable and not transferable.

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

## Do not trust us. Check.

You talk to one endpoint. It is an enclave, sealed hardware that proves what code it runs, and it checks the enclaves that run the models. Your prompt is encrypted on the way and opened only inside those two.

1. You check the gateway. TDX quote and TLS endorsement: you are talking to the enclave, not to a proxy in front of it.

2. The gateway checks each GPU. CPU and GPU attestation and key binding, before use and every 15 minutes.

- [The source is open](https://github.com/sealedin): rebuild the image and compare its measurement with the one the enclave reports.
- TLS ends inside the enclave, and the enclave endorses the certificate you are connected to.
- We see spend and balance per key, not your requests.

[What is verified, and what is not](/trust.md)
