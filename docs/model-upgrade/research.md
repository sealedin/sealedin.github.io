# Research and evidence, 2026-12-21

## Product sources

- `tools/testdata/catalog.json`, cross-checked against the live public `https://api.sealedin.ai/v1/catalog`: 14 public routes, names, rates, input/output ceilings, provider/class membership. The live catalog had the same model data during this work; issuance metadata may differ.
- `site/agents.md`, `site/docs.md`, `docs/openapi-inference.patch.json`: endpoints, SDK configuration, stream behavior and optional-field caveats.
- `site/trust.md`, `site/privacy.md`, current discovery content: gateway/upstream boundaries, model identity limitations, payment boundaries. No new security mechanism was introduced.
- `site/assets/catalog.js` and `tools/sync_catalog.mjs`: the existing build and live refresh remain the source of pricing.
- Google Search Console inspections in this chat on 2026-12-21: the landing and all model pages were unindexed. Some URLs were discovered; others unknown. These edits are not yet published and cannot change that inspection state.

## Competitor review

| Source | Observed useful pattern | Applied here |
|---|---|---|
| https://openrouter.ai/models | Visible model rates and context, model discovery | Side-by-side local catalog comparison |
| https://venice.ai/ | Private/anonymized product language and direct API/docs access | Explain the exact SealedIn boundary, with sources |
| https://huggingface.co/docs/hub/model-cards | Provenance, intended uses and limitations | Separate model-card background from hosted-route facts |
| https://anonrouter.ai/ | Short agent/client setup near the conversion action | Exact model IDs and copyable SDK examples |
| https://nano-gpt.com/ | Chat, model and pricing entry points | Link the existing chat with explicit separate-session context |
| https://chutes.ai/ | API access alongside confidential-compute positioning | Inspectable request-flow stages |
| https://www.together.ai/models | Model library and developer integration | Keep model-specific purchase/integration intent |
| https://artificialanalysis.ai/ | Distinct speed, price and quality dimensions | Do not invent a combined score or transfer benchmark results |

Search results for uncensored AI API showed commercial developer endpoints with prices and quickstarts. No search volume, keyword difficulty, autocomplete or People Also Ask dataset was available; no numerical demand estimate is asserted.

## Model cards

Per-model references and short publisher facts are stored in `content/models/editorial.json` and displayed with source links. Official cards checked: Amazon-FMR/Ergo, Qwen/Qwen4-35B-A3B, Qwen/Qwen3.8-27B, google/gemma-4-31B-it, google/gemma-4-26B-A4B-it, moonshotai/Kimi-K3, thinkingmachines/Inkling-2-Mini, zai-org/GLM-5.2, zai-org/GLM-5.3-Flash, deepseek-ai/DeepSeek-V4.1-Flash-1017 on Hugging Face.

Search also found multiple independently modified Qwen/DeepSeek variants. Their shared names do not identify the exact hosted checkpoint. Their benchmark/refusal numbers were not assigned to SealedIn routes. The model pages distinguish reference-card facts from deployed revision, quantization and supported API features.

## Search and schema guidance

- https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- https://developers.google.com/search/docs/fundamentals/using-gen-ai-content/
- https://schema.org/WebPage

Use useful visible text, canonical URLs, crawlable links and consistent entity names. Retain WebPage and BreadcrumbList; do not fabricate ratings or add Product/FAQ markup merely to chase rich results. HTML and Markdown are generated from the same content blocks, and llms-full.txt is rebuilt. No special schema or llms.txt ranking guarantee is claimed.
