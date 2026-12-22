<!-- generated:discovery -->
<!-- model-id: deepseek-v4.1-flash-uncensored -->
# DeepSeek-V4.1-Flash Uncensored API

Uncensored DeepSeek with ordered upstream failover. One public model ID, prepaid token billing and a documented confidential inference route.

OpenAI & Anthropic formats · Prepaid access · Documented trust boundaries

Input / 1M: $0.35 · Output / 1M: $1.4 · Input ceiling: 1M · Output ceiling: 384K

Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [View API examples](#your-first-request)

## Your prompts. Your business.

A private route for DeepSeek-V4.1-Flash Uncensored. An Intel TDX gateway, attested inference infrastructure and evidence you can inspect.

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

This uncensored DeepSeek class tries its ordered upstreams before a response begins. The primary is labelled abliterated and the fallback is labelled uncensored. A stable public ID therefore does not pin one set of model weights.

### Evaluate resilient text workflows

Use a task whose output you can validate across upstream variants. Save the response model field when running reproducible tests.

### When to compare another model

Use a direct available route when upstream identity matters more than failover. The standard DeepSeek route is a separate variant.

Suggested evaluation workloads, not measured capability rankings. Editorial reviewed 2026-12-21.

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

Catalog input and output limits are separate ceilings. Model identity is a catalog claim, not attestation of model weights.

## The model behind the route.

Reference: [deepseek-ai/DeepSeek-V4.1-Flash-1017](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017), published by DeepSeek AI. Reviewed 2026-12-21. Publisher model-card facts, not hosted-route measurements.

- Base license: MIT

Hosted and modified variants may differ in precision, template, enabled features and license obligations. The route catalog governs API limits. Confirm a derivative’s own card and revision before reusing weights.

## Behavior, without assumptions.

This exact route is marked uncensored in the catalog. That describes intended response behavior; it does not promise zero refusals, correctness or unrestricted downstream use.

An upstream is labelled abliterated; fallback can select a different variant. The modification method is not independently established.

The catalog alone does not establish architecture, parameter count, license, quantization, release date, supported languages or a tested tool/vision/structured-output matrix for the deployed variant. Publisher model-card background is listed separately. We do not infer them from the model name. Upstream documentation and an exact deployed revision are needed before making those claims.

## Price your workload.

Input: $0.35 / 1M tokens. Output: $1.4 / 1M tokens.

Example: 1,000 input + 256 output tokens = $0.000708 per request; 100 requests/day = $0.07084 daily and $2.1252 per 30-day month.

Formula: (input tokens × input rate + output tokens × output rate) / 1,000,000. Excludes retries and unreported upstream accounting. Use the HTML calculator for other workloads.

## Your first request.

Set SEALEDIN_KEY in your local environment. Run on your server or local machine. Requests consume prepaid credit.

### cURL

```bash
curl --fail-with-body --max-time 600 https://api.sealedin.ai/v1/chat/completions \
  -H "Authorization: Bearer $SEALEDIN_KEY" \
  -H "Content-Type: application/json" \
  -d '{
  "model": "deepseek-v4.1-flash-uncensored",
  "messages": [
    {
      "role": "user",
      "content": "Write a Python function that returns unique items in their original order. Include two small test cases."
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
        model="deepseek-v4.1-flash-uncensored",
        messages=[{"role": "user", "content": "Write a Python function that returns unique items in their original order. Include two small test cases."}],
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
  "model": "deepseek-v4.1-flash-uncensored",
  "messages": [
    {
      "role": "user",
      "content": "Write a Python function that returns unique items in their original order. Include two small test cases."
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
        model="deepseek-v4.1-flash-uncensored",
        messages=[{"role": "user", "content": "Write a Python function that returns unique items in their original order. Include two small test cases."}],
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
        model="deepseek-v4.1-flash-uncensored", max_tokens=256,
        messages=[{"role": "user", "content": "Write a Python function that returns unique items in their original order. Include two small test cases."}])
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
| [DeepSeek-V4.1-Flash Uncensored](/model-deepseek-v4-1-flash-uncensored.md) | $0.35 | $1.4 | 1048576 | 393216 |
| [DeepSeek-V4.1-Flash](/model-nearai-deepseek-ai-deepseek-v4-1-flash-1017.md) | $0.3 | $1.2 | 1048576 | 65536 |
| [Ergo](/model-chutes-amazon-fmr-ergo-tee.md) | $0.85 | $2.65 | 1048576 | 131072 |
| [Qwen4-35B](/model-chutes-qwen-qwen4-35b-a3b-tee.md) | $0.029 | $0.175 | 1048576 | 65536 |

All routes share the documented SealedIn trust assumptions. No quality, speed or tool-support ranking is implied.

## Follow the request.

### 01 / Your application

Your client holds the key and plaintext. Its logs and connected tools have their own data policies. Ordinary SDKs do not verify attestation.

### 02 / Gateway

HTTPS terminates inside the Intel TDX gateway. Client-side checks are described in the trust guide. The gateway handles authorization and prepaid accounting.

### 03 / Inference route

The gateway checks upstream CPU/GPU evidence and key binding, then encrypts requests to the selected instance. Ordered failover may select different weights.

### 04 / Response

The response returns through the gateway to your client. SealedIn states no prompt/response retention. Billing retains spend and balance; hosting can observe traffic metadata.

Upstream attestation does not prove model weights or upstream prompt handling. NEAR AI deployment control, hardware-vendor and documented beta assumptions apply. [Trust model](/trust.md) · [Privacy](/privacy.md).

## Test before you commit.

Use a task whose output you can validate across upstream variants. Save the response model field when running reproducible tests.

Suggested prompt: Write a Python function that returns unique items in their original order. Include two small test cases.

Not a recorded response. Use your own prepaid key with the quickstart. No inference runs on this page. [Open the existing chat](https://chat.sealedin.ai/) and select the model if available; it has separate session and data handling. Record requested and returned IDs, date, parameters, usage and acceptance result. No route-specific performance measurements are published here.

Hosted inference avoids GPU provisioning. Self-hosting needs a verified license, weights and hardware plan. No unverified memory estimates are supplied.

## DeepSeek-V4.1-Flash Uncensored: practical answers.

### How do I use DeepSeek-V4.1-Flash Uncensored without a GPU?

Obtain a prepaid SealedIn key and use the exact model ID in the quickstart. The hosted route runs inference; your application sends HTTPS requests.

### Is DeepSeek-V4.1-Flash Uncensored uncensored?

This exact route is marked uncensored in the catalog. That describes intended response behavior; it does not promise zero refusals, correctness or unrestricted downstream use.

### Does the context limit guarantee a full-length answer?

No. Input and output limits are separate catalog ceilings. The upstream may reject combinations or stop early. Validate your actual workload.

### Can I use tools or strict JSON schemas?

The gateway accepts compatible fields, but per-model support is not established by this catalog. Validate outputs and tool arguments before production use.

### Will my key be sent to analytics?

These page interactions never collect a key, prompt or model response. Billing and authentication remain in the existing purchase flow.

### Does a class always run the same weights?

No. Ordered upstream failover can change variants. The response model field identifies the upstream that answered.

## One key. No account.

Buy prepaid API credit from $5. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.

USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. [Compare payment routes](/coins.md).

[Get your API key](/#buy) · [Read setup instructions](/agents.md) · [See all models and prices](/models.md)

## Check the source.

Sources: [public catalog](https://api.sealedin.ai/v1/catalog), [integration guide](/agents.md), [API reference](/docs.md), [trust model](/trust.md), [privacy policy](/privacy.md).

Editorial reviewed 2026-12-21. No architecture, license or benchmark is inferred from a similarly named base model.
