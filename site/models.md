> Beta. Some things may not work as described yet.

# <!-- catalog:count-cap -->Fourteen<!-- /catalog:count-cap --> models.

Open-weight models over one attested API, <!-- catalog:uncensored-among -->four of them uncensored<!-- /catalog:uncensored-among -->. USD per million tokens, input / output. Every model runs on an attested GPU in sealed hardware. The signed price sheet is at `https://api.sealedin.ai/v1/catalog`.

<!-- catalog:models-table -->

### Two upstreams, automatic failover

| Model | Context | Max output | Price |
|---|---:|---:|---:|
| DeepSeek-V4.1-Flash Uncensored `deepseek-v4.1-flash-uncensored`: NEAR AI deepseek-ai/DeepSeek-V4.1-Flash-1017-abliterated, then Chutes dealignai/DeepSeek-V4.1-Flash-1017-UNCENSORED-TEE | 1M | 384K | 0.35 / 1.4 |
| Qwen3.8-27B `qwen3.8-27b`: Chutes Qwen/Qwen3.8-27B-TEE, then NEAR AI Qwen/Qwen3.8-27B | 256K | 64K | 0.06 / 1.35 |
| Qwen3.8-27B Uncensored `qwen3.8-27b-uncensored`: NEAR AI Qwen/Qwen3.8-27B-abliterated, then Chutes orcarouter/Qwen3.8-27B-Uncensored-TEE | 256K | 64K | 0.06 / 1.5 |

### Chutes

| Model | Context | Max output | Price |
|---|---:|---:|---:|
| Ergo `chutes/Amazon-FMR/Ergo-TEE` | 1M | 128K | 0.85 / 2.65 |
| Qwen4-35B `chutes/Qwen/Qwen4-35B-A3B-TEE` | 1M | 64K | 0.029 / 0.175 |
| Gemma-4-31B Heretic `chutes/coder3101/gemma-4-31B-it-heretic-TEE` (uncensored) | 128K | 64K | 0.4 / 1.2 |
| GLM-5.3-Flash Uncensored `chutes/dealignai/GLM-5.3-Flash-UNCENSORED-TEE` | 1M | 128K | 0.165 / 0.55 |
| Gemma-4-26B `chutes/google/gemma-4-26B-A4B-it-TEE` | 256K | 64K | 0.032 / 0.117 |
| Gemma-4-31B Turbo `chutes/google/gemma-4-31B-turbo-TEE` | 128K | 64K | 0.12 / 0.37 |
| Kimi-K3 `chutes/moonshotai/Kimi-K3-TEE` | 1M | 64K | 1.85 / 9.5 |
| Inkling-2-Mini `chutes/thinkingmachines/Inkling-2-Mini-TEE` | 256K | 64K | 0.0241 / 0.0965 |
| GLM-5.2 `chutes/zai-org/GLM-5.2-TEE` | 1M | 64K | 1.25 / 3.95 |

### NEAR AI

| Model | Context | Max output | Price |
|---|---:|---:|---:|
| DeepSeek-V4.1-Flash `nearai/deepseek-ai/DeepSeek-V4.1-Flash-1017` | 1M | 64K | 0.3 / 1.2 |
| GLM-5.3-Flash `nearai/z-ai/glm-5.3-flash` | 1M | 128K | 0.08 / 0.5 |

<!-- /catalog:models-table -->

An id without a provider prefix is a class: one model at two upstreams. The first one answers; if it fails before the reply starts, the second one answers instead. The `model` field of the reply names the upstream that answered. A class costs the higher of its two list prices. A key issued earlier works with the ids sold now; `GET /v1/models` lists them.

Prices as of <!-- catalog:list-date -->2026-12-14<!-- /catalog:list-date -->.

[How the GPU attestation is checked](/trust.md)

[Blog: API routing, uncensored models and private inference](/blog.md)
