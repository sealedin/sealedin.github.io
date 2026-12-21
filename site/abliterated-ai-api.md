<!-- generated:discovery -->
# Abliterated AI API. Private by design.

Access routes with abliterated model variants through one private API. See which upstream is selected, understand the fallback, and connect your existing client.

Full prompt privacy. Zero prompt retention. No account.



Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [Try the API](#make-your-first-api-call)

## Routes with abliterated variants

The catalog identifies these routes by an upstream ID containing “abliterated”. This identifies the advertised variant, not an independent verification of its weights or modification method. The model pages show the ordered upstreams and current prices.

<!-- catalog:abliterated-directory -->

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

<!-- /catalog:abliterated-directory -->

## Know which variant answers

A class ID represents an ordered route. If its first upstream fails before the response starts, the gateway can use the next member. Members can have different weights. The response’s model field identifies the upstream that answered.

An abliterated primary does not mean every fallback is the same abliterated model. Do not rely on the class to pin exact weights. If your application needs a particular revision, confirm an available direct route and its provenance before use.

Abliteration and privacy describe different properties. Model behavior depends on the variant; confidentiality depends on the route. SealedIn provides the private route. For the distinction, read the [uncensored and abliterated API guide](/blog-uncensored-llm-api.md).

## Full privacy for your prompts and responses

Your prompts and responses stay inside confidential compute. SealedIn combines an Intel TDX gateway with attested inference infrastructure, with no prompt or response storage and no training on your conversations. Privacy is built into the route, not a paid account upgrade.

The privacy promise covers model traffic. Your own application, external tools and payment route have separate boundaries. The website uses analytics; billing retains spend and balance per key. Read the [trust model](/trust.md) and [privacy policy](/privacy.md) for the architecture and assumptions.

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

## One key. No account.

Buy prepaid API credit from $5. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.

USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. [Compare payment routes](/coins.md).

[Get your API key](/#buy) · [Read setup instructions](/agents.md) · [See all models and prices](/models.md)

## Questions before your first call

### Which API format do I use?

Use OpenAI Chat Completions or Anthropic Messages with the exact public class ID. Upstream names in the route table are not interchangeable with public model IDs.

### Can the answer still be a refusal?

Yes. A behavioral label is not a promise of zero refusals, correctness or suitability for every task. Test the exact route against your application’s acceptance criteria.

### Does attestation prove the model weights?

No. The trust model explains what the gateway and upstream checks establish. Catalog identity and model-weight provenance are separate from prompt privacy.

### Where are all uncensored models?

The [uncensored AI API catalog](/uncensored-ai-api.md) includes uncensored routes whether or not an upstream is labelled abliterated.
