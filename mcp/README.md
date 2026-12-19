# SealedIn MCP server

Local MCP server for Claude Code, Cursor, Claude Desktop and other stdio MCP clients. Node.js 22 or later. Uses the official MCP TypeScript SDK v2, including compatibility with older MCP clients.

## Install from source

```sh
git clone https://github.com/sealedin/sealedin.github.io.git
cd sealedin.github.io
npm ci --prefix mcp --ignore-scripts
```

The npm package name in package.json is reserved for this source tree; no npm release is published. Do not run `npx @sealedin/mcp`.

## Connect

In your MCP client's configuration, replace the absolute path below with the cloned repository path. If your GUI client cannot find Node, use the absolute path returned by `which node` as `command`.

```json
{
  "mcpServers": {
    "sealedin": {
      "command": "node",
      "args": ["/absolute/path/sealedin.github.io/mcp/src/cli.mjs"]
    }
  }
}
```

Claude Code, from the cloned repository:

```sh
claude mcp add --transport stdio sealedin -- node "$PWD/mcp/src/cli.mjs"
```

Start by asking: “List SealedIn's uncensored models with their current prices.” No key or payment is needed for discovery. These commands connect a local tool server; they do not replace the assistant's own model. There is no hosted MCP URL in this release.

## Tools

| Tool | Access | Purpose |
| --- | --- | --- |
| `sealedin_list_models` | Public | Live catalog, prices, context, pagination, uncensored and abliterated-route filters |
| `sealedin_get_model` | Public | Exact model ID, capabilities recorded in the catalog and ordered upstream routes |
| `sealedin_search_docs` | Public | Search official documentation and return excerpts with sources |
| `sealedin_read_docs` | Public | Read a documentation topic with pagination |
| `sealedin_get_balance` | Local key | Read spend and remaining prepaid credit, without returning the key or alias |
| `sealedin_chat` | Explicit opt-in and key | One bounded text inference call, with actual upstream model and token usage |

Seven official documentation pages are also exposed as MCP resources. Catalog fields come from the live service; model IDs and prices are not frozen in the package. `has_abliterated_route` matches upstream names, not an independent analysis of model weights. A class may fail over to a different variant.

## Enable inference deliberately

Set these in the MCP server process environment using your client's local secret configuration. Never paste the key into a chat or tool argument. Restart the MCP server after changing the environment.

- `SEALEDIN_KEY`: existing prepaid SealedIn key. With this alone, balance lookup is enabled, but inference remains off.
- `SEALEDIN_ENABLE_INFERENCE=1`: exposes the billable chat tool.
- `SEALEDIN_MAX_CALLS=1`: maximum attempted inference calls per process (default 1, range 1 to 1000).
- `SEALEDIN_MAX_OUTPUT_TOKENS=1024`: maximum output requested per call (default 1024, range 1 to 16384, also checked against the live model limit).

Choose limits with the owner. Every `sealedin_chat` call must supply an exact model ID, text messages and `max_tokens`. The request is limited to 20 messages and 64 KiB of serialized messages. Only one inference call runs at a time. The server validates catalog membership and key access before submitting it. Failed or cancelled submitted requests still consume a call slot because they may have been billed. No automatic retries, buying, top-ups or wallet operations are implemented.

These are call and output limits, not a dollar budget. Input tokens also cost money. A restart resets the call counter. The gateway enforces the key's prepaid budget; use a separately funded key for a persistent spending boundary. Other clients spending the same key are outside this adapter's counter. Configure your MCP host's tool timeout to allow the live catalog's call timeout (currently documented by the API); a shorter client timeout can cancel a call that still incurs cost.

## Privacy and trust

The adapter sends requests directly to `https://api.sealedin.ai` and fetches reference pages from `https://sealedin.ai`. It opens no listening port, uses no telemetry, writes no prompts, responses or keys to disk, and does not print private HTTP errors. HTTP redirects are refused. Credentials are only sent to authenticated API endpoints; never to documentation requests. Standard proxy settings and the surrounding local runtime remain the owner's responsibility.

Prompts and replies pass through the local MCP client and the connected assistant. The host can retain tool arguments and results under its own policy. SealedIn's private inference does not make that external conversation private. This adapter uses ordinary HTTPS and does not independently verify enclave attestation or the signed catalog; see https://sealedin.ai/trust. It must not be advertised as an attestation-verifying client.

## Development and checks

```sh
npm ci --prefix mcp --ignore-scripts
npm test --prefix mcp
node mcp/test/live-smoke.mjs
```

Unit and protocol tests use mock HTTP responses and an actual stdio client process. The optional live smoke test uses only public catalog and documentation endpoints. It never reads a key or runs a paid inference request.

Source: https://github.com/sealedin/sealedin.github.io/tree/main/mcp
Setup: https://sealedin.ai/mcp
License: MIT, as in the repository root.
