# Coding-agent integrations

`tools/coding-agents.mjs` produces the four downloadable configurations during the normal catalog sync. `tools/discovery.mjs` renders `/coding-agents` and its Markdown twin, with setup for Goose, Pi, Continue, Cline, OpenCode, Kilo and Crush. Model IDs, names, prices and limits come from the public SealedIn catalog; never edit generated downloads directly.

`docs/coding-agent-capabilities.json` is reviewed metadata keyed by exact public route. Initial review (2026-12-22) uses the precise Chutes and NEAR routes and the intersection of fallback members, including modified variants. It does not infer properties from model names. Unknown IDs remain available with conservative capabilities until reviewed.

Sources:
- https://api.sealedin.ai/v1/catalog
- https://llm.chutes.ai/v1/models
- https://cloud-api.near.ai/v1/models
- https://github.com/sealedin/gateway/blob/80ef441a417d7c9c6bdb967ae3cdb5a5e9532421/gateway/config.yaml
- https://github.com/sealedin/gateway/blob/80ef441a417d7c9c6bdb967ae3cdb5a5e9532421/gateway/request_guard.py

Pi disables direct reasoning effort, store, developer-role and strict-tool fields. The gateway drops ordinary reasoning_effort and template thinking switches; a client's thinking-level selector is not advertised as a working control. Gemma routes default to non-thinking; other reviewed routes retain server-default reasoning. No upstream cache discounts are copied: Pi and Goose use the normal input rate as a conservative cache-cost estimate, documented on the setup page.

Validation:
- `node tools/sync_catalog.mjs --from tools/testdata/catalog.json`
- `node --test tools/*.test.mjs`
- Pi JSON against https://pi.dev/schemas/models.schema.json.
- Continue models against `continuedev/continue:packages/config-yaml/src/schemas/models.ts` and a YAML parser. JSON syntax is a YAML 1.2 subset.
- OpenCode JSON against https://opencode.ai/config.json and its models.dev schema reference.
- Goose fields against `aaif-goose/goose:crates/oi-kit-providers/src/declarative.rs` and its provider documentation. Goose prices are per token; Pi/OpenCode prices are per million tokens.

These are static configuration and schema checks. No paid inference or end-to-end agent run was performed. Client installations and API keys are not modified by the generator.
