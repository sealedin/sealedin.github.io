> Beta. Some things may not work as described yet.

# Gateway v0.1.6: two attested upstreams, one model ID

14 December 2026

Until now, every model served by SealedIn ran at Chutes. Gateway v0.1.6 adds NEAR AI Cloud as a second attested upstream, introduces three model classes that can fall back between providers, and updates the catalog to 14 models. Our markup stays at zero.

## A second upstream, checked before the request leaves

The gateway enclave now sends requests to NEAR AI Cloud as well as Chutes. Before sending a request to NEAR AI Cloud, it checks the Intel TDX quote, guest measurements, the application and key service reported by the enclave, and NVIDIA GPU evidence.

The request is encrypted to the key vouched for by attestation. If a report fails verification, the model is not used.

That check has a specific boundary: the egress does not verify the provenance of the container image NEAR AI deploys inside its enclave. Request confidentiality on that upstream therefore still rests on NEAR AI's control of its deployments. The upstream also remains responsible for which weights answer, as it does at Chutes.

## Three model classes, each with two upstreams

Three models are now available under shared class IDs:

- `qwen3.8-27b`
- `qwen3.8-27b-uncensored`
- `deepseek-v4.1-flash-uncensored`

Each class contains a model from both upstreams. You request one class ID; the gateway tries the cheaper upstream first.

If that upstream refuses, fails before the reply starts, or sends nothing for five seconds on a stream before the reply starts, the request goes to the other upstream. Once a reply has started, it is never retried. A stream that has already begun is not restarted on another provider.

The response's `model` field identifies the upstream model that answered. The signed catalog lists each class's members in the order they are tried, so the routing order is visible.

## A refreshed catalog: 14 models

The new additions are:

| Upstream | Added models |
| --- | --- |
| Chutes | Qwen4-35B-A3B, Gemma-4-26B, Gemma-4-31B turbo, Inkling-2-Mini, Amazon Ergo |
| NEAR AI Cloud | DeepSeek V4.1 Flash, GLM-5.3 Flash |

Three models were removed after Chutes withdrew them:

- `Qwen3.5-397B-A17B-TEE`
- `DeepSeek-V4-Flash-0731-TEE`
- `Inkling-2-Mini-Uncensored-TEE`

The separate IDs for the three models now represented by classes have also been removed. If you use any of the six removed IDs, update your configuration to the corresponding class ID where applicable, or choose another model from the catalog.

## Zero markup, updated upstream prices

Prices follow the upstream price lists dated 14 December 2026. SealedIn's markup remains zero.

A model class is priced at the higher of its members' list prices, calculated separately for input and output. Trying the cheaper upstream first does not mean the class is billed at that upstream's lower rate.

Chutes raised several prices this month, and some SealedIn prices moved with them. The signed price sheet at `/v1/catalog` is the reference for model availability, class membership and pricing.

## For clients that verify the gateway

The workload changed in this release. The new compose-hash in RTMR3 is:

```text
7fb3397b48e3a153ff7c69e68cbe2d642cbceb495b6c90b4157207b382a089d7
```

MRTD and RTMR0–2 are unchanged.

The catalog signature tag is now `sealedin-catalog-v2`, because class entries include a `members` field. Verifier integrations need to account for the new workload hash and catalog signature format.

## What to update

Check the model IDs in your application against the new catalog. Replace any removed IDs, review the current input and output prices, and update your verifier integration if you pin the workload or verify catalog signatures.

Gateway v0.1.6 adds a second attested route for inference and makes fallback explicit in the signed catalog, with the limits of those checks stated alongside them.
