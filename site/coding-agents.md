<!-- generated:discovery -->
# Use SealedIn with coding agents

Bring your SealedIn API key to your coding assistant. These configurations contain the current public catalog and use the OpenAI-compatible inference endpoint.

Full prompt privacy. Zero prompt retention. No account.



Beta. Check model availability and compatibility before production use.

[Get your API key](https://sealedin.ai/#buy) · [Try the API](#make-your-first-api-call)

## Before connecting

Use an existing prepaid key from [SealedIn](/#buy). Set `SEALEDIN_API_KEY` locally; never commit the key. Downloaded files contain environment references, not credentials. Back up existing configuration and merge the SealedIn entry instead of replacing other providers.

Configuration formats were checked against current client documentation. No paid end-to-end agent session was run. A local configuration adds the provider to your client; it does not mean an upstream catalog PR has been accepted.

Downloads refresh from the public catalog during site builds. Re-download to update prices and models. Image and reasoning capabilities are reviewed by exact route; newly listed routes use conservative defaults until reviewed. Model availability can change between downloads.

## Goose

Download [sealedin-goose.json](/sealedin-goose.json) into `~/.config/goose/custom_providers/` on macOS/Linux, or `%APPDATA%\Block\goose\config\custom_providers\` on Windows. Set `SEALEDIN_API_KEY`, then select SealedIn in Goose Desktop or run:

```bash
goose session start --provider sealedin --model chutes/zai-org/GLM-5.2-TEE
```

Goose expects the complete `/v1/chat/completions` URL. The download supplies it and enables streaming. Its cost fields are USD per token. See [Goose custom providers](https://github.com/aaif-goose/goose/blob/main/documentation/docs/getting-started/providers.md#configure-custom-provider).

## Pi

Download [sealedin-pi.json](/sealedin-pi.json) and merge `providers.sealedin` into `~/.pi/agent/models.json` (or the agent directory selected by your Pi installation). Set `SEALEDIN_API_KEY`, open `/model` and choose SealedIn.

The configuration uses `openai-completions` and disables unsupported store, strict-tool and reasoning-effort fields. A thinking-level selector does not control SealedIn reasoning. The listed reasoning models use their server defaults. See [Pi model configuration](https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/models.md).

## Continue

Download [sealedin-continue.yaml](/sealedin-continue.yaml). For a fresh setup, use it as `~/.continue/config.yaml`; otherwise merge its `models` entries into your existing configuration. The file uses JSON syntax, which is valid YAML. Set `SEALEDIN_API_KEY` in your local Continue secrets file `~/.continue/.env`, then reload Continue and select a SealedIn model.

These are chat, edit and apply models, with tool use declared for reviewed routes. No embedding or autocomplete endpoint is implied. See [Continue configuration](https://docs.continue.dev/reference).

## Cline

In API provider settings choose **OpenAI Compatible**. Enter base URL `https://api.sealedin.ai/v1`, paste your prepaid API key into the key field, and set the exact model ID below. Enable streaming. Model IDs include provider prefixes and are case-sensitive.

```text
chutes/zai-org/GLM-5.2-TEE
```

Use the context limit and prices from the [model catalog](/models.md) for the selected route. Do not copy upstream cache discounts or reasoning-effort switches. Choose a vision-capable route before enabling image input. A native provider proposal is tracked in [Cline discussion #16193](https://github.com/cline/cline/discussions/16193).

## OpenCode and Kilo

Download [sealedin-opencode.json](/sealedin-opencode.json) and merge `provider.sealedin` into the client configuration. For OpenCode this is `~/.config/opencode/opencode.json`; in Kilo use its own configuration file. Set `SEALEDIN_API_KEY` before launching the client, then choose SealedIn and a model.

Both clients consume models.dev data. The [models.dev submission](https://github.com/anomalyco/models.dev/pull/17564) covers the built-in catalog after upstream acceptance and refresh. This custom configuration works independently of that submission.

## Crush

A full provider entry and catalog sync have been submitted to [Catwalk #910](https://github.com/charmbracelet/catwalk/pull/910), the catalog used by Crush. Until that is accepted and reaches your client, use Crush’s documented custom OpenAI-compatible provider setup with `https://api.sealedin.ai/v1` and an exact model ID.

## Costs and data handling

Inference spends your prepaid balance. Downloads use SealedIn input/output prices; Pi and Goose estimate cached input at the normal input rate because SealedIn does not publish cache discounts. This is a conservative estimate, not a separate cache tariff.

These clients use HTTPS and do not independently verify SealedIn attestation. Their local history, tool execution, telemetry and any external services have their own data handling. Read the [SealedIn trust model](/trust.md) and your client settings before sending private code.

If authentication fails, check your key and balance. If a model is unavailable, download the latest catalog. Request timeouts can still incur charges; avoid automatic retry loops. See the [API reference](/docs.md).
