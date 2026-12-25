# SealedIn MCP server

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-sealedin-sealedin-github-io-a31f7e69/badge.svg)](https://www.tensorblock.co/mcp/servers/github-sealedin-sealedin-github-io-a31f7e69)

Official SealedIn tools for Claude Code, Cursor, Claude Desktop and other MCP clients. Choose a hosted public discovery endpoint or a local client with optional inference.

## Private AI without signup

SealedIn is a private AI router with no account, email or registration required. Access uncensored models and routes to abliterated models through OpenAI-compatible and Anthropic-compatible APIs, using a prepaid key for inference.

The inference gateway runs inside Intel TDX, terminates TLS inside the enclave and encrypts requests to CPU/GPU environments whose attestation it checks. The public catalog needs no key. Hardware, upstream deployment and documented beta access assumptions remain part of the trust model.

The MCP adapter uses HTTPS and does not independently verify attestation. Privacy also depends on the documented hardware and upstream trust assumptions and the data handling of your connected AI assistant. See the [gateway documentation](https://github.com/sealedin/gateway#sealedin-gateway) and [trust model](https://sealedin.ai/trust).

## Remote: connect one URL

```
https://sealedin-mcp.vercel.app/mcp
```

Transport: Streamable HTTP. No key or login required. The remote service exposes the four public model and documentation tools, plus seven documentation resources. It does not accept API keys, access balances or run inference. Hosted on Vercel; normal hosting request metadata applies. Never send prompts, keys or other private content to this discovery endpoint.

Claude Code:

```sh
claude mcp add --transport http sealedin https://sealedin-mcp.vercel.app/mcp
```

Cursor or another client supporting URL-based MCP configuration:

```json
{
  "mcpServers": {
    "sealedin": { "url": "https://sealedin-mcp.vercel.app/mcp" }
  }
}
```

For Claude or ChatGPT custom connectors, add the same URL with no authentication, where your account and workspace allow custom MCP connectors. Client and plan availability varies. This is a tool connection, not a replacement of the host assistant's underlying model.

## Local: npm client

Requires Node.js 22 or later. Run the pinned release:

```sh
npx -y sealedin-mcp@0.2.0
```

The command waits for an MCP client on stdin; it is not an interactive chat interface. Configure it in your MCP client instead:

```json
{
  "mcpServers": {
    "sealedin": {
      "command": "npx",
      "args": ["-y", "sealedin-mcp@0.2.0"]
    }
  }
}
```

On Windows, clients that cannot launch npx directly can use `command: "cmd"` with `args: ["/c", "npx", "-y", "sealedin-mcp@0.2.0"]`. If your GUI client cannot find Node or npx, configure its executable path locally.

Claude Code:

```sh
claude mcp add --transport stdio sealedin -- npx -y sealedin-mcp@0.2.0
```

Start by asking: “List SealedIn's uncensored models with their current prices.” No key or payment is needed for discovery.

## Install from source

```sh
git clone https://github.com/sealedin/sealedin.github.io.git
cd sealedin.github.io
npm ci --prefix mcp --ignore-scripts
```

Configure your client's `command` as `node` and `args` as `["/absolute/path/sealedin.github.io/mcp/src/cli.mjs"]`.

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

The local adapter sends requests directly to `https://api.sealedin.ai` and fetches reference pages from `https://sealedin.ai`. It opens no listening port, uses no telemetry, writes no prompts, responses or keys to disk, and does not print private HTTP errors. HTTP redirects are refused. Credentials are only sent to authenticated API endpoints; never to documentation requests. Standard proxy settings and the surrounding local runtime remain the owner's responsibility.

Prompts and replies pass through the local MCP client and the connected assistant. The host can retain tool arguments and results under its own policy. SealedIn's private inference does not make that external conversation private. This adapter uses ordinary HTTPS and does not independently verify enclave attestation or the signed catalog; see https://sealedin.ai/trust. It must not be advertised as an attestation-verifying client.

## Development and checks

```sh
npm ci --prefix mcp --ignore-scripts
npm test --prefix mcp
node mcp/test/live-smoke.mjs
node mcp/test/remote-smoke.mjs
```

Unit and protocol tests use mock HTTP responses and an actual stdio client process. The optional live smoke test uses only public catalog and documentation endpoints. It never reads a key or runs a paid inference request.

Source: https://github.com/sealedin/sealedin.github.io/tree/main/mcp
Setup: https://sealedin.ai/mcp
License: MIT, as in the repository root.

## Hosted deployment

`api/mcp.mjs` serves the public-only factory, independently of any inference environment variables. `vercel.json` routes `/mcp` and `/health` to that function. Only fixed public origins are called upstream. The adapter bounds request size, validates Host and Origin, refuses Authorization headers and query strings, and applies a per-instance request limit. This limit is not a distributed abuse-control system; hosting limits and billing monitoring remain necessary. Public catalog and documentation responses are cached in memory for up to 60 seconds. Failed loads are evicted.

Deploy from `mcp/` with `vercel deploy --prod`. The hosted service must never be given a SealedIn API key. A local key belongs only in the user's stdio process environment. No private inference traffic should pass through the public Vercel service.

## Directory listing

[SealedIn MCP on Glama](https://glama.ai/mcp/servers/sealedin/sealedin.github.io): public discovery for the privacy-focused AI router, including uncensored models and routes to abliterated models.
