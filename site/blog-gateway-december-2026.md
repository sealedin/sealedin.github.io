> Beta. Some things may not work as described yet.

# Gateway v0.1.7–v0.1.11: clearer metrics, updated routing and DeepSeek fallback

26 December 2026 · Release notes

December Gateway updates: a richer signed catalog, public performance metrics, NEAR AI-first routing, restored DeepSeek fallback and revised prices.

Since [Gateway v0.1.6](/blog-gateway-v0-1-6) introduced a second upstream, five releases have made the route easier to inspect and changed how model classes are served. This roundup covers v0.1.7 through v0.1.11, published on 15–25 December 2026. The behavior described below is the state at v0.1.11.

The main changes for API users: more service information in the signed catalog, a public performance endpoint, NEAR AI first in every model class, and two upstream members again for DeepSeek V4.1 Flash Uncensored. Several prices also increased.

## The signed catalog carries more of the service

[v0.1.7](https://github.com/sealedin/gateway/releases/tag/v0.1.7) added model names, uncensored flags, input and output token limits, and service-wide limits to `/v1/catalog`. Clients can read purchase, request and timeout limits from the same signed source as the model catalog.

The new `list_sources` field records a URL and date for each upstream price list. It replaces `list_as_of` and `list_source`, so integrations that read those older fields need updating. The catalog signature tag is now `sealedin-catalog-v3`; later fields can arrive under that tag, so consumers should tolerate unknown fields.

Eligible older keys are brought forward to the current model catalog when the gateway starts. This applies to keys whose model lists contain SealedIn's current or retired IDs; it does not reset their budgets, rate limits or blocked status.

The release also made `docs/openapi.json` in the gateway repository the source of the API description and allowed pages on `sealedin.ai` to read `/v1/quote` and `/v1/tls` in the browser. Reading evidence is only the first step of verification.

## Performance figures are now public

[v0.1.8](https://github.com/sealedin/gateway/releases/tag/v0.1.8) added aggregated upstream call statistics for the operator. [v0.1.10](https://github.com/sealedin/gateway/releases/tag/v0.1.10) exposed a smaller public view through `GET /v1/performance`, with no API key required:

```sh
curl --fail-with-body https://api.sealedin.ai/v1/performance
```

For each catalog model and answering upstream, the endpoint reports success rate, p50 and p95 first-byte latency, and output tokens per second. It includes the current UTC day and the seven UTC days ending with it. Class results are also split by the member on which a call ended.

Read these figures with their measurement boundaries:

- Success rate excludes request faults with status 400, 413 or 422 and clients that disconnected.
- First-token latency is measured to the first byte of the reply, which can precede actual text. It includes attestation and earlier class members tried, but excludes time spent in the gateway before the request reaches the egress.
- Output speed excludes the wait for the first byte. Latency percentiles are estimates from fixed buckets.
- A figure is `null` below the 20-call minimum. Counters live in memory and reset on restart; `since` tells you when collection began.
- Responses are cached for one minute and are not signed by the enclave key. The endpoint uses the gateway certificate endorsed by `/v1/tls`; it returns 503 if the egress does not answer.

No request or key details, call counts, statuses or failure reasons are published through this endpoint. These are service observations with stated limits, not a promise about the next request.

## NEAR AI goes first, and unavailable members are skipped

[v0.1.9](https://github.com/sealedin/gateway/releases/tag/v0.1.9) changed the class routing rule: NEAR AI is tried first and Chutes is the fallback, regardless of list price. Only `qwen3.8-27b` changed order; the two uncensored classes already used NEAR AI first. This supersedes the cheaper-first rule described in our v0.1.6 post.

Before serving a class, the egress checks the upstream model list. A member that has disappeared or is no longer listed as TEE-served is skipped. The preceding available member is then treated as the last one, without the five-second handoff deadline. If the list cannot be read within two seconds, the existing behavior is retained. If all members are unlisted, the last member is still asked so the upstream returns its own error.

The response's `model` field continues to identify the member that answered. Class pricing still uses the higher member price, separately for input and output. Once a reply has started, the gateway does not retry it on another provider.

## DeepSeek has two members again, with AMD SEV-SNP support

The old Chutes member of `deepseek-v4.1-flash-uncensored` had disappeared from its upstream list. During v0.1.9 and v0.1.10, the class could answer only through NEAR AI, despite the stale member still appearing in the signed catalog.

[v0.1.11](https://github.com/sealedin/gateway/releases/tag/v0.1.11) moves both members to the 1214 snapshots, restoring the class to two members: NEAR AI first, Chutes second. Applications keep the same class ID.

NEAR AI serves the new snapshot from AMD SEV-SNP enclaves. The gateway now supports these reports and admits enclaves only when their launch measurement and compose hash match the measured policy. A request to this class can therefore run in an AMD SEV-SNP enclave rather than an Intel TDX one.

The accepted SEV-SNP values were captured on 23 December. If NEAR AI redeploys with different values, the class will use Chutes alone until a release updates the policy.

The trust boundary remains: the egress does not verify the provenance of the container image NEAR AI deploys inside its enclave. Confidentiality on that upstream still depends on NEAR AI's control of deployments. Attestation also does not prove which model weights produced an answer. See the [trust model](/trust) before deciding whether this route fits your workload.

## Price changes across these releases

The table below records the changes in v0.1.9 and v0.1.11. Amounts are USD per million tokens, shown as input / output. These are historical release prices; check the [signed catalog](https://api.sealedin.ai/v1/catalog) for the price charged when you integrate.

| Model ID | Before | At v0.1.11 | Changed in |
| --- | --- | --- | --- |
| `chutes/Qwen/Qwen4-35B-A3B-TEE` | 0.029 / 0.175 | 0.036 / 0.22 | v0.1.9 |
| `chutes/google/gemma-4-26B-A4B-it-TEE` | 0.032 / 0.117 | 0.04 / 0.146 | v0.1.9 |
| `chutes/thinkingmachines/Inkling-2-Mini-TEE` | 0.0241 / 0.0965 | 0.06 / 0.24 | v0.1.9 |
| `qwen3.8-27b` | 0.06 / 1.35 | 0.075 / 1.56 | v0.1.9 |
| `chutes/zai-org/GLM-5.2-TEE` | 1.25 / 3.95 | 1.35 / 4.25 | v0.1.11 |
| `chutes/moonshotai/Kimi-K3-TEE` | 1.85 / 9.50 | 2.30 / 12.00 | v0.1.11 |
| `qwen3.8-27b-uncensored` | 0.06 / 1.50 | 0.10 / 2.00 | v0.1.11 |
| `deepseek-v4.1-flash-uncensored` | 0.35 / 1.40 | 0.55 / 1.40 | v0.1.11 |

Markup remains zero. A class uses the highest member list price for each token direction, even if the cheaper member answers. Prices change with releases; between an upstream price change and the next release, the catalog price remains the price charged.

## What to review in your integration

Read the current catalog, move parsers to `list_sources`, and account for the `sealedin-catalog-v3` signature tag. Check your budget against the revised prices and record the response's model ID when evaluating class behavior.

Use `/v1/performance` to inform testing, while allowing for missing values and counter resets. If you pin gateway measurements, review the compose hash and image digests in the release you intend to trust. MRTD and RTMR0–2 are unchanged across these releases, but the compose hash in RTMR3 changes with each release.

For developers reusing the gateway, v0.1.8 also moved the router packages from `internal/` to importable `router/` packages. Payment code remains internal; the move itself did not change client routes, prices or limits.

Full notes and pinned image digests: [v0.1.7](https://github.com/sealedin/gateway/releases/tag/v0.1.7), [v0.1.8](https://github.com/sealedin/gateway/releases/tag/v0.1.8), [v0.1.9](https://github.com/sealedin/gateway/releases/tag/v0.1.9), [v0.1.10](https://github.com/sealedin/gateway/releases/tag/v0.1.10), [v0.1.11](https://github.com/sealedin/gateway/releases/tag/v0.1.11).
