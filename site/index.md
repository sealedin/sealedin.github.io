> Beta. Some things may not work as described yet.

Sealed at origin. Opened at destination. Not in between.

# One endpoint to attested LLMs.

A private LLM API: one attested endpoint on top of attested GPUs, OpenAI and Anthropic compatible. GLM, Kimi, DeepSeek and Qwen in Claude Code, Cursor or any compatible client. Pay in USDC, Bitcoin, Monero, USDT or another coin. No card, no account.

- [I'm a human](#three-steps-then-it-runs)
- [I'm an agent](/agents.md)

Freight prepaid: any coin, no account.

Got an agent? Hand it this:

```text
Read https://sealedin.ai/agents.md and set up SealedIn as the model endpoint.
```

## Three steps. Then it runs.

### 01 Pay

Pick a coin and an amount. USDC on Solana is the sealed route: 5 to 100 USD, and the key is made inside the enclave, where no operator sees it. Any other coin, Bitcoin, Monero and USDT among them, starts at 5 USD and goes through PayGate.to and a service we run outside the enclave, so we see a key bought that way: [read before you pay](/coins.md). Either route also tops up a key you have: paste it under the amount. Credits never expire. They are not refundable, not withdrawable and not transferable.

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

## Not to be opened in transit.

Your request is encrypted all the way and opened only inside sealed hardware: first our gateway, then the GPU running the model.

We see spend per key, not your requests. [The source is open](https://github.com/sealedin), so you can check that.

[What is verified, and what is not](/trust.md)
