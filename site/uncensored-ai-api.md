<!-- generated:discovery -->
# Uncensored AI API. Fully private.

Build with uncensored models without giving up prompt privacy. One API key, familiar OpenAI and Anthropic formats, and confidential inference from gateway to model.

Full prompt privacy. Zero prompt retention. No account.



Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [Try the API](#make-your-first-api-call)

## Choose your uncensored model

These routes are marked uncensored in the current SealedIn catalog. Prices are in USD per million tokens. Open a model page for its exact ID, input and output limits, and upstream route.

<!-- catalog:uncensored-directory -->

### [Gemma-4-31B Heretic](/model-chutes-coder3101-gemma-4-31b-it-heretic-tee.md)

`chutes/coder3101/gemma-4-31B-it-heretic-TEE`

Uncensored. Context 128K, max output 64K, uncensored

$0.4 input / $1.2 output per 1M tokens.

Chutes · Attested inference

### [GLM-5.3-Flash Uncensored](/model-chutes-dealignai-glm-5-3-flash-uncensored-tee.md)

`chutes/dealignai/GLM-5.3-Flash-UNCENSORED-TEE`

Uncensored. Context 1M, max output 128K

$0.165 input / $0.55 output per 1M tokens.

Chutes · Attested inference

### [DeepSeek-V4.1-Flash Uncensored](/model-deepseek-v4-1-flash-uncensored.md)

`deepseek-v4.1-flash-uncensored`

Uncensored. Context 1M, max output 384K

$0.35 input / $1.4 output per 1M tokens.

Ordered upstream failover. See the route details.

### [Qwen3.8-27B Uncensored](/model-qwen3-8-27b-uncensored.md)

`qwen3.8-27b-uncensored`

Uncensored. Context 256K, max output 64K

$0.06 input / $1.5 output per 1M tokens.

Ordered upstream failover. See the route details.

<!-- /catalog:uncensored-directory -->

## Full privacy for your prompts and responses

Your prompts and responses stay inside confidential compute. SealedIn combines an Intel TDX gateway with attested inference infrastructure, with no prompt or response storage and no training on your conversations. Privacy is built into the route, not a paid account upgrade.

The privacy promise covers model traffic. Your own application, external tools and payment route have separate boundaries. The website uses analytics; billing retains spend and balance per key. Read the [trust model](/trust.md) and [privacy policy](/privacy.md) for the architecture and assumptions.

## An API for your application

- Creative applications: evaluate tone, character consistency and long-form writing on your own briefs.
- Research and analysis: work with supplied material and test factual accuracy separately from refusal behavior.
- Developer tools: use a familiar client, explicit model selection and an output budget. Tool support depends on the selected model.

Uncensored describes model behavior, not a guarantee that every request is answered or that every answer is correct. Your application remains responsible for its own rules and downstream tool use. Read [how to evaluate uncensored models](/blog-uncensored-llm-evaluation.md).

## Make your first API call

Already have a key? Set `SEALEDIN_KEY` in your local environment. The example uses a small output limit and disables streaming so the JSON response is easy to inspect. A successful call consumes credit.

```bash
curl --max-time 600 https://api.sealedin.ai/v1/chat/completions \
  -H "Authorization: Bearer $SEALEDIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "chutes/coder3101/gemma-4-31B-it-heretic-TEE",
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

## One key. No account.

Buy prepaid API credit from $5. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.

USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. [Compare payment routes](/coins.md).

[Get your API key](/#buy) · [Read setup instructions](/agents.md) · [See all models and prices](/models.md)

## Questions before your first call

### Is this OpenAI-compatible?

Yes, use the Chat Completions endpoint with a SealedIn key and exact catalog ID. Compatibility does not imply support for every OpenAI endpoint or every optional feature on every model.

### Is uncensored the same as abliterated?

No. Uncensored is a behavior label. Abliterated describes a model modification. See the [abliterated API routes](/abliterated-ai-api.md) for upstream variants identified that way.

### Are prompts stored?

SealedIn does not store prompts or responses. Billing retains spend and balance; the website and payment routes have separate data handling described in the privacy policy.

### Can I switch models?

Yes. Change the model ID while keeping the same endpoint and key. Check your key’s available models with GET /v1/models.
