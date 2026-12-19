<!-- generated:discovery -->
<!-- model-id: deepseek-v4.1-flash-uncensored -->
# DeepSeek-V4.1-Flash Uncensored API

DeepSeek-V4.1-Flash Uncensored combines a stable API model ID with ordered upstream failover. Use it when you want the route to recover from an upstream failure before a response begins. The variants behind the class are listed below.

Full prompt privacy. Zero prompt retention. No account.

Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [Try the API](#make-your-first-api-call)

## Model details and pricing

<!-- catalog:model-details -->

| Detail | Value |
|---|---|
| Model ID | deepseek-v4.1-flash-uncensored |
| Model type | Uncensored |
| Input price / 1M tokens | $0.35 |
| Output price / 1M tokens | $1.4 |
| Maximum input tokens | 1048576 |
| Maximum output tokens | 393216 |
| Route | NEAR AI deepseek-ai/DeepSeek-V4.1-Flash-1017-abliterated, then Chutes dealignai/DeepSeek-V4.1-Flash-1017-UNCENSORED-TEE |
| Price list date | 2026-12-14 |

<!-- /catalog:model-details -->

Prices are taken from the [public catalog](https://api.sealedin.ai/v1/catalog). Input and output have separate rates. Reasoning and output accounting depend on the upstream. Available credit and concurrent requests also affect whether a call is admitted.

## Choose the route deliberately

This ID has ordered upstream failover before a response starts. A fallback can change the model variant. The returned model field identifies the upstream that answered. The class uses the higher input and output rates of its members.

OpenAI Chat Completions and Anthropic Messages are gateway interfaces. Optional tool calls, JSON output, vision and reasoning settings depend on the upstream model; the public catalog does not declare a tested capability matrix. Validate the features your application requires.

The advertised limits are ceilings, not a promise that every combination of input and output fits. Start with a small output budget and handle upstream validation errors.

## Make your first API call

Already have a key? Set `SEALEDIN_KEY` in your local environment. The example uses a small output limit and disables streaming so the JSON response is easy to inspect. A successful call consumes credit.

```bash
curl --max-time 600 https://api.sealedin.ai/v1/chat/completions \
  -H "Authorization: Bearer $SEALEDIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "deepseek-v4.1-flash-uncensored",
  "messages": [
    {
      "role": "user",
      "content": "Write a short opening scene set in a city at night."
    }
  ],
  "max_tokens": 256,
  "stream": false
}'
```

For OpenAI SDKs, use `https://api.sealedin.ai/v1` as the base URL. For Anthropic-compatible clients, use `https://api.sealedin.ai`. Set the exact model ID shown above. General-purpose SDKs use HTTPS but do not perform SealedIn attestation verification automatically.

For longer replies, use `stream: true`, read the stream to completion and allow the catalog call timeout. An early disconnect is not a guarantee of zero cost. See [agent setup with Python and JavaScript](/agents.md) and the [API reference](/docs.md).

## Full privacy for your prompts and responses

Your prompts and responses stay inside confidential compute. SealedIn combines an Intel TDX gateway with attested inference infrastructure, with no prompt or response storage and no training on your conversations. Privacy is built into the route, not a paid account upgrade.

The privacy promise covers model traffic. Your own application, external tools and payment route have separate boundaries. The website uses analytics; billing retains spend and balance per key. Read the [trust model](/trust.md) and [privacy policy](/privacy.md) for the architecture and assumptions.

## One key. No account.

Buy prepaid API credit from $5. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.

USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. [Compare payment routes](/coins.md).

[Get your API key](/#buy) · [Read setup instructions](/agents.md) · [See all models and prices](/models.md)

## Compare other models

- [Gemma-4-31B Heretic](/model-chutes-coder3101-gemma-4-31b-it-heretic-tee.md)
- [GLM-5.3-Flash Uncensored](/model-chutes-dealignai-glm-5-3-flash-uncensored-tee.md)
- [Qwen3.8-27B](/model-qwen3-8-27b.md)

[All models and prices](/models.md) · [Uncensored API](/uncensored-ai-api.md) · [Abliterated API](/abliterated-ai-api.md)
