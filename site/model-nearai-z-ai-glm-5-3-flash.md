<!-- generated:discovery -->
<!-- model-id: nearai/z-ai/glm-5.3-flash -->
# GLM-5.3-Flash API

Standard GLM Flash through NEAR AI. Inspect current rates, compare the uncensored alternative and make your first API call.

OpenAI & Anthropic formats · Prepaid access · Documented trust boundaries

Input / 1M: $0.08 · Output / 1M: $0.5 · Input ceiling: 1M · Output ceiling: 128K

Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [View API examples](#your-first-request)

## Your prompts. Your business.

A private route for GLM-5.3-Flash. An Intel TDX gateway, attested inference infrastructure and evidence you can inspect.

### 01 / Check the code. Check the connection.

SealedIn runs its gateway inside Intel TDX. Its attestation quote measures the running code and binds the enclave key; a signed endorsement links that key to the TLS certificate. TLS terminates inside the enclave. [Inspect the trust model](/trust.md).

### 02 / The gateway checks the next stop.

Before routing a request, the gateway checks upstream CPU and GPU attestation and encryption-key binding. It encrypts the request to that instance and periodically rechecks the evidence. [Verification walkthrough](/blog-attested-inference-verification.md).

### 03 / No prompt archive. No account required.

SealedIn does not store prompts or responses. Billing retains spend and balance per key. API access needs no email or account; the API does not use the website’s advertising tags. [Data policy](/privacy.md).

### 04 / Open source. Open to inspection.

The gateway source is public. Rebuild its image and compare the measurement with the enclave’s evidence. The model price catalog is signed by the enclave. [Gateway source](https://github.com/sealedin/gateway).

Know the boundary: ordinary SDKs do not independently verify attestation. Hardware evidence does not prove model weights or upstream prompt handling; hardware and upstream deployment trust assumptions apply. Website analytics, your application and payment services have separate data boundaries.

[Build with SealedIn](https://sealedin.ai/#buy).

## Know the exact route.

The standard GLM Flash route selects NEAR AI, while the uncensored GLM Flash entry selects Chutes. This makes provider provenance part of the selection alongside token prices and model behavior.

### Evaluate structured extraction

Extract fields from supplied prose, parse the result in your application and reject invalid fields. Do not assume JSON enforcement from the model name.

### When to compare another model

Try the uncensored GLM entry for a separate alignment evaluation. Tool calling and strict schemas still need per-route validation.

Suggested evaluation workloads, not measured capability rankings. Editorial reviewed 2026-12-21.

## Model details and pricing

<!-- catalog:model-details -->

| Detail | Value |
|---|---|
| Model ID | nearai/z-ai/glm-5.3-flash |
| Model type | Standard |
| Input price / 1M tokens | $0.08 |
| Output price / 1M tokens | $0.5 |
| Maximum input tokens | 1048576 |
| Maximum output tokens | 131072 |
| Route | NEAR AI / z-ai/glm-5.3-flash |
| Price list date | 2026-12-14 |

<!-- /catalog:model-details -->

Catalog input and output limits are separate ceilings. Model identity is a catalog claim, not attestation of model weights.

## The model behind the route.

Reference: [zai-org/GLM-5.3-Flash](https://huggingface.co/zai-org/GLM-5.3-Flash), published by Z.ai. Reviewed 2026-12-21. Publisher model-card facts, not hosted-route measurements.

- Architecture: Hybrid sparse and linear attention
- Parameters: 320B total; 18B active
- License: MIT

Hosted and modified variants may differ in precision, template, enabled features and license obligations. The route catalog governs API limits. Confirm a derivative’s own card and revision before reusing weights.

## Behavior, without assumptions.

This exact route is not marked uncensored in the catalog. Use it as a standard baseline when comparing response behavior.

No specific weight-modification method is established here.

The catalog alone does not establish architecture, parameter count, license, quantization, release date, supported languages or a tested tool/vision/structured-output matrix for the deployed variant. Publisher model-card background is listed separately. We do not infer them from the model name. Upstream documentation and an exact deployed revision are needed before making those claims.

## Price your workload.

Input: $0.08 / 1M tokens. Output: $0.5 / 1M tokens.

Example: 1,000 input + 256 output tokens = $0.000208 per request; 100 requests/day = $0.0208 daily and $0.624 per 30-day month.

Formula: (input tokens × input rate + output tokens × output rate) / 1,000,000. Excludes retries and unreported upstream accounting. Use the HTML calculator for other workloads.

## Your first request.

Set SEALEDIN_KEY in your local environment. Run on your server or local machine. Requests consume prepaid credit.

### cURL

```bash
curl --fail-with-body --max-time 600 https://api.sealedin.ai/v1/chat/completions \
  -H "Authorization: Bearer $SEALEDIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "nearai/z-ai/glm-5.3-flash",
  "messages": [
    {
      "role": "user",
      "content": "Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object."
    }
  ],
  "max_tokens": 256,
  "stream": false
}'
```

### Python

```python
# pip install openai
import os
from openai import OpenAI, APIError

client = OpenAI(api_key=os.environ["SEALEDIN_KEY"],
    base_url="https://api.sealedin.ai/v1", timeout=600, max_retries=0)
try:
    reply = client.chat.completions.create(
        model="nearai/z-ai/glm-5.3-flash",
        messages=[{"role": "user", "content": "Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object."}],
        max_tokens=256, stream=False)
    print(reply.choices[0].message.content)
except APIError as error:
    print("Request failed; HTTP status:", getattr(error, "status_code", None))
```

### JavaScript

```javascript
// npm install openai; run as a server-side .mjs file
import OpenAI from "openai";
const client = new OpenAI({apiKey: process.env.SEALEDIN_KEY,
  baseURL: "https://api.sealedin.ai/v1", timeout: 600000, maxRetries: 0});
try {
  const reply = await client.chat.completions.create({
  "model": "nearai/z-ai/glm-5.3-flash",
  "messages": [
    {
      "role": "user",
      "content": "Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object."
    }
  ],
  "max_tokens": 256,
  "stream": false
});
  console.log(reply.choices[0].message.content);
} catch (error) {
  console.error("Request failed; HTTP status:", error.status ?? "network error");
}
```

### Streaming

```python
# pip install openai
import os
from openai import OpenAI, APIError
client = OpenAI(api_key=os.environ["SEALEDIN_KEY"],
    base_url="https://api.sealedin.ai/v1", timeout=600, max_retries=0)
try:
    with client.chat.completions.create(
        model="nearai/z-ai/glm-5.3-flash",
        messages=[{"role": "user", "content": "Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object."}],
        max_tokens=256, stream=True) as stream:
        for chunk in stream:
            if chunk.choices:
                print(chunk.choices[0].delta.content or "", end="", flush=True)
except APIError as error:
    print("Stream failed; HTTP status:", getattr(error, "status_code", None))
```

### Anthropic

```python
# pip install anthropic
import os
from anthropic import Anthropic, APIError
client = Anthropic(api_key=os.environ["SEALEDIN_KEY"],
    base_url="https://api.sealedin.ai", timeout=600, max_retries=0)
try:
    reply = client.messages.create(
        model="nearai/z-ai/glm-5.3-flash", max_tokens=256,
        messages=[{"role": "user", "content": "Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object."}])
    for item in reply.content:
        if item.type == "text":
            print(item.text)
except APIError as error:
    print("Request failed; HTTP status:", getattr(error, "status_code", None))
```

Examples disable automatic retries. Timeouts and interrupted streams may cost credit. SDKs do not independently verify attestation. Optional parameters depend on the upstream. [API reference](/docs.md).

## Compare the trade-offs.

USD per million tokens. Catalog limits, not measured performance.

| Model | Input | Output | Input ceiling | Output ceiling |
|---|---:|---:|---:|---:|
| [GLM-5.3-Flash](/model-nearai-z-ai-glm-5-3-flash.md) | $0.08 | $0.5 | 1048576 | 131072 |
| [GLM-5.3-Flash Uncensored](/model-chutes-dealignai-glm-5-3-flash-uncensored-tee.md) | $0.165 | $0.55 | 1048576 | 131072 |
| [GLM-5.2](/model-chutes-zai-org-glm-5-2-tee.md) | $1.25 | $3.95 | 1048576 | 65535 |
| [Ergo](/model-chutes-amazon-fmr-ergo-tee.md) | $0.85 | $2.65 | 1048576 | 131072 |

All routes share the documented SealedIn trust assumptions. No quality, speed or tool-support ranking is implied.

## Follow the request.

### 01 / Your application

Your client holds the key and plaintext. Its logs and connected tools have their own data policies. Ordinary SDKs do not verify attestation.

### 02 / Gateway

HTTPS terminates inside the Intel TDX gateway. Client-side checks are described in the trust guide. The gateway handles authorization and prepaid accounting.

### 03 / Inference route

The gateway checks upstream CPU/GPU evidence and key binding, then encrypts requests to the catalogued instance.

### 04 / Response

The response returns through the gateway to your client. SealedIn states no prompt/response retention. Billing retains spend and balance; hosting can observe traffic metadata.

Upstream attestation does not prove model weights or upstream prompt handling. NEAR AI deployment control, hardware-vendor and documented beta assumptions apply. [Trust model](/trust.md) · [Privacy](/privacy.md).

## Test before you commit.

Extract fields from supplied prose, parse the result in your application and reject invalid fields. Do not assume JSON enforcement from the model name.

Suggested prompt: Extract name and appointment day from this fictional sentence: Alex will visit on Thursday. Return a JSON object.

Not a recorded response. Use your own prepaid key with the quickstart. No inference runs on this page. [Open the existing chat](https://chat.sealedin.ai/) and select the model if available; it has separate session and data handling. Record requested and returned IDs, date, parameters, usage and acceptance result. No route-specific performance measurements are published here.

Hosted inference avoids GPU provisioning. Self-hosting needs a verified license, weights and hardware plan. No unverified memory estimates are supplied.

## GLM-5.3-Flash: practical answers.

### How do I use GLM-5.3-Flash without a GPU?

Obtain a prepaid SealedIn key and use the exact model ID in the quickstart. The hosted route runs inference; your application sends HTTPS requests.

### Is GLM-5.3-Flash uncensored?

This exact route is not marked uncensored in the catalog. Use it as a standard baseline when comparing response behavior.

### Does the context limit guarantee a full-length answer?

No. Input and output limits are separate catalog ceilings. The upstream may reject combinations or stop early. Validate your actual workload.

### Can I use tools or strict JSON schemas?

The gateway accepts compatible fields, but per-model support is not established by this catalog. Validate outputs and tool arguments before production use.

### Will my key be sent to analytics?

These page interactions never collect a key, prompt or model response. Billing and authentication remain in the existing purchase flow.

### Does a class always run the same weights?

This page uses a direct provider-prefixed route. Even here, catalog identity is separate from attestation of model weights.

## One key. No account.

Buy prepaid API credit from $5. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.

USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. [Compare payment routes](/coins.md).

[Get your API key](/#buy) · [Read setup instructions](/agents.md) · [See all models and prices](/models.md)

## Check the source.

Sources: [public catalog](https://api.sealedin.ai/v1/catalog), [integration guide](/agents.md), [API reference](/docs.md), [trust model](/trust.md), [privacy policy](/privacy.md).

Editorial reviewed 2026-12-21. No architecture, license or benchmark is inferred from a similarly named base model.
