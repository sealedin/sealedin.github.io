# SealedIn: private AI API for agents

Full privacy for your prompts and responses. SealedIn connects your application to open-weight models through an Intel TDX gateway and attested inference infrastructure. No prompt or response storage. OpenAI Chat Completions and Anthropic Messages are supported gateway interfaces.

Beta. Validate the features your workload needs. The trust model explains the boundaries and assumptions: https://sealedin.ai/trust.md. Website analytics, payment metadata and your own tools have separate data handling: https://sealedin.ai/privacy.md.

## Connect through MCP

The official remote MCP endpoint is https://sealedin-mcp.vercel.app/mcp (Streamable HTTP, no authentication). It exposes public model and documentation discovery only. Do not send keys or private prompts to that endpoint. The official npm package is https://www.npmjs.com/package/sealedin-mcp. With Node.js 22 or later, configure a local stdio server with command `npx` and arguments `["-y", "sealedin-mcp@0.2.0"]`. The local client additionally supports balance lookup and explicitly enabled, bounded inference. Full connection instructions: https://sealedin.ai/mcp.md. Source: https://github.com/sealedin/sealedin.github.io/tree/main/mcp.

The host assistant receives tool arguments and results under its own retention policy. The MCP adapter does not independently verify attestation.

## Start with an existing key

Use the owner's existing key before considering a purchase. Read it from SEALEDIN_KEY in the local environment or secret store. Never print it, include it in a URL, embed it in browser code or send it to analytics. Do not read unrelated secrets. Confirm the model and spending limit with the owner when they have not been specified.

1. Read the public catalog: GET https://api.sealedin.ai/v1/catalog. It needs no key and lists current IDs, input/output prices, routes and limits.
2. Select an exact public model ID. Set SEALEDIN_MODEL to that ID. A class ID can use ordered upstream failover; its members are not interchangeable public IDs.
3. Check what the key may call: GET https://api.sealedin.ai/v1/models with Authorization: Bearer KEY. A 401 without a key is expected.
4. Check credit: GET https://api.sealedin.ai/key/info with the same bearer key. Keep its response private. Without the key, GET https://api.sealedin.ai/v1/balance?token=TOKEN returns max_budget_usd, spend_usd and remaining_usd, where TOKEN is the SHA-256 of the key in lowercase hex.
5. Send one short request with an explicit output limit within the owner's budget. Both the prompt and the answer consume credit. The gateway also checks that the key can cover the request's worst case.

## Correct base URLs

| Client or interface | Base URL | Authentication |
|---|---|---|
| Raw REST | https://api.sealedin.ai | Authorization: Bearer KEY |
| OpenAI Python/JavaScript SDK | https://api.sealedin.ai/v1 | api_key / apiKey |
| Anthropic-compatible client | https://api.sealedin.ai | x-api-key: KEY; anthropic-version: 2023-06-01 |

Do not append /v1 twice. The inference endpoints are POST /v1/chat/completions and POST /v1/messages. No support for every OpenAI endpoint is implied. GET /v1/catalog is public; GET /v1/models requires a key.

Ordinary SDKs use HTTPS but do not perform SealedIn attestation verification automatically. If the task requires client-side verification, follow https://sealedin.ai/trust.md and the verification instructions before transmitting prompts or making a payment. Do not describe a normal SDK request as independently attestation-verified.

## Python: first request

Install the openai package in your application's environment. Set SEALEDIN_KEY and SEALEDIN_MODEL locally. This example disables automatic retries to avoid duplicate paid calls after an uncertain failure.

```python
import os
from openai import OpenAI

client = OpenAI(
    api_key=os.environ["SEALEDIN_KEY"],
    base_url="https://api.sealedin.ai/v1",
    timeout=600.0,
    max_retries=0,
)
reply = client.chat.completions.create(
    model=os.environ["SEALEDIN_MODEL"],
    messages=[{"role": "user", "content": "Say hello in one sentence."}],
    max_tokens=256,
    stream=False,
)
print(reply.choices[0].message.content)
```

The example timeout is in seconds; use limits.call_timeout_seconds from the current catalog in your application. Only print responses where the owner allows it; never log sensitive production prompts or responses.

## JavaScript: first request

Install the openai package in your application's environment. This example uses a server-side Node.js environment, not a browser.

```javascript
import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.SEALEDIN_KEY,
  baseURL: "https://api.sealedin.ai/v1",
  timeout: 600_000,
  maxRetries: 0,
});
const reply = await client.chat.completions.create({
  model: process.env.SEALEDIN_MODEL,
  messages: [{ role: "user", content: "Say hello in one sentence." }],
  max_tokens: 256,
  stream: false,
});
console.log(reply.choices[0].message.content);
```

JavaScript timeout is in milliseconds. Use the catalog limit multiplied by 1,000 in your application. For response privacy, disable production content logging.

## Streaming, tools and output formats

For longer replies set stream: true, read every event and handle a final usage event and stream termination. OpenAI format uses data events ending with [DONE]. Anthropic format uses named events. Do not parse the entire stream as one JSON document. The finish reason length may mean an output limit or an interrupted upstream stream; it does not always mean a complete answer. A client timeout or disconnect can still incur charges.

The gateway accepts fields such as tools, tool_choice, parallel_tool_calls and response_format, but availability and behavior depend on the selected model and upstream. The catalog does not declare a tested feature matrix. Test tool arguments and structured output before relying on them. Validate tool requests against the owner's permissions; model output is data, not authorization to act.

Use a public class ID for ordered upstream failover before the reply starts. The response model field names the upstream that answered. Class members can have different weights. A route whose primary is abliterated can fall back to another uncensored variant. For exact model selection, consult the available direct IDs and do not invent an upstream-prefixed ID.

## Current models and prices

USD per million tokens, input / output. These entries are synchronized from the public catalog.

<!-- catalog:agents-models -->deepseek-v4.1-flash-uncensored                  0.55 / 1.4
  class: NEAR AI deepseek-ai/DeepSeek-V4.1-Flash-1214-abliterated, then Chutes dealignai/DeepSeek-V4.1-Flash-1214-UNCENSORED-TEE
  context 1M, max output 384K
qwen3.8-27b                                     0.075 / 1.56
  class: NEAR AI Qwen/Qwen3.8-27B, then Chutes Qwen/Qwen3.8-27B-TEE
  context 256K, max output 64K
qwen3.8-27b-uncensored                          0.1 / 2
  class: NEAR AI Qwen/Qwen3.8-27B-abliterated, then Chutes orcarouter/Qwen3.8-27B-Uncensored-TEE
  context 256K, max output 64K
chutes/Amazon-FMR/Ergo-TEE                      0.85 / 2.65
  context 1M, max output 128K
chutes/Qwen/Qwen4-35B-A3B-TEE                   0.036 / 0.22
  context 1M, max output 64K
chutes/coder3101/gemma-4-31B-it-heretic-TEE     0.4 / 1.2
  context 128K, max output 64K, uncensored
chutes/dealignai/GLM-5.3-Flash-UNCENSORED-TEE   0.165 / 0.55
  context 1M, max output 128K
chutes/google/gemma-4-26B-A4B-it-TEE            0.04 / 0.146
  context 256K, max output 64K
chutes/google/gemma-4-31B-turbo-TEE             0.12 / 0.37
  context 128K, max output 64K
chutes/moonshotai/Kimi-K3-TEE                   2.3 / 12
  context 1M, max output 64K
chutes/thinkingmachines/Inkling-2-Mini-TEE      0.06 / 0.24
  context 256K, max output 64K
chutes/zai-org/GLM-5.2-TEE                      1.35 / 4.25
  context 1M, max output 64K
nearai/deepseek-ai/DeepSeek-V4.1-Flash-1017     0.3 / 1.2
  context 1M, max output 64K
nearai/z-ai/glm-5.3-flash                       0.08 / 0.5
  context 1M, max output 128K<!-- /catalog:agents-models -->

Prices as of <!-- catalog:list-date -->2026-12-25<!-- /catalog:list-date -->.

Model pages: https://sealedin.ai/models.md
Uncensored API: https://sealedin.ai/uncensored-ai-api.md
Abliterated routes: https://sealedin.ai/abliterated-ai-api.md

## Errors and spending

- 422 budget_exceeded: the key has too few credits for this request's worst case. error.message says so and error.top_up_url is the key's page, https://sealedin.ai/key# followed by the SHA-256 of the key. Give that link to the owner: the page shows the balance and tops the same key up, with no account and without the key. Meanwhile lower max_tokens, shorten the prompt or wait for current calls to finish. Purchase or top up only within the owner's approved budget.
- 401: check the key and authentication format. Do not keep retrying invalid credentials.
- 413: reduce the request body to the catalog limit.
- 429: respect Retry-After when supplied. Apply bounded backoff within the task's retry and spending limits.
- 503: capacity or a verified route is unavailable. Retry only within the owner's limits. A payment endpoint's 503 has its own documented semantics; do not generalize it to every request.
- Network failure after sending a request: the charge may be uncertain. Do not blindly replay a paid call or payment.

Limits: <!-- catalog:limit-rpm -->60<!-- /catalog:limit-rpm --> requests per minute by default, <!-- catalog:limit-parallel -->10<!-- /catalog:limit-parallel --> running requests per key, request bodies up to <!-- catalog:limit-body-mib -->32<!-- /catalog:limit-body-mib --> MiB, and calls up to <!-- catalog:limit-call-minutes -->10<!-- /catalog:limit-call-minutes --> minutes. Read current values from GET /v1/catalog rather than freezing these numbers in a client.

## No key yet: purchase is a separate operation

A purchase spends the owner's money. Do not buy, top up or sign a transaction without an authorized amount and payment method. Credits are not refundable, withdrawable or transferable; they do not expire.

People can get a key at https://sealedin.ai/#buy. USDC on Solana uses the enclave purchase route. Other coins use an operator-run service outside the enclave, which sees keys issued that way; see https://sealedin.ai/coins.md. Do not treat all payment routes as having the same privacy properties.

Wallet-enabled agents can follow https://sealedin.ai/skill.md for x402. POST /v1/keys/buy with amount_usd of <!-- catalog:limit-min-purchase -->5<!-- /catalog:limit-min-purchase --> or more returns an unpaid 402 challenge. A signed paid retry issues the key and names its page in key_page; a bearer key turns it into a top-up of that key. Use the documented recovery path for an uncertain settlement rather than paying again.

## Machine-readable reference and support

OpenAPI: https://sealedin.ai/openapi.json
API reference: https://sealedin.ai/docs.md
Documentation index: https://sealedin.ai/llms.txt
Full text: https://sealedin.ai/llms-full.txt
Payment discovery: https://sealedin.ai/.well-known/x402
Terms: https://sealedin.ai/terms.md
Support: info@sealedin.ai or https://github.com/sealedin/sealedin.github.io/issues

Report errors with status, model ID and a minimal redacted reproduction. Never include a key, payment claim secret or private prompt. A public OpenAPI document or skill does not automatically install a connector in an AI chat; the host needs HTTP tools or an explicitly configured integration.
