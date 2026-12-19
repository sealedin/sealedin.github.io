<!-- generated:discovery -->
# SealedIn MCP server.

Private AI without an account, email or registration. Discover uncensored models, abliterated routes and live prices through remote MCP. Use the local client and a prepaid key for inference.

Remote HTTP · Local stdio · Live model discovery

Beta. Check model availability and compatibility before production use.

[Connect your agent](#connect-your-mcp-client) · [View source](https://github.com/sealedin/sealedin.github.io/tree/main/mcp)

## How the router protects requests

The inference gateway runs inside Intel TDX, terminates TLS inside the enclave and encrypts requests to CPU/GPU environments whose attestation it checks. The public catalog needs no key. Hardware, upstream deployment and documented beta access assumptions remain part of the trust model.

The gateway repository currently documents beta root access and diagnostic metadata logs. This is not a guarantee of zero operator access or zero metadata. The MCP adapter does not independently verify attestation, and the host assistant can retain tool inputs and results. See the [gateway documentation](https://github.com/sealedin/gateway#sealedin-gateway).

## Useful before your first API call

- Browse live model IDs, prices and context limits. Filter uncensored models and routes with an abliterated upstream.
- Inspect an exact model and its ordered fallback routes.
- Search the official documentation and read source excerpts.
- Check your prepaid balance with a locally configured key.
- Enable bounded, billable text inference explicitly when you need it.

Discovery needs no account or key. Choose the remote Streamable HTTP endpoint or the local stdio client. The hosted endpoint exposes public discovery only; balance and inference tools run locally.

## Connect your MCP client

For hosted public discovery, add this URL to a client that supports Streamable HTTP. No authentication is required:

```text
https://sealedin-mcp.vercel.app/mcp
```

Claude Code:

```bash
claude mcp add --transport http sealedin https://sealedin-mcp.vercel.app/mcp
```

Cursor and other URL-based MCP clients:

```json
{
  "mcpServers": {
    "sealedin": {
      "url": "https://sealedin-mcp.vercel.app/mcp"
    }
  }
}
```

For Claude or ChatGPT custom connectors, use the same URL with no authentication where your account and workspace allow custom connectors. Do not send API keys or private prompts to the hosted discovery service.

Ask your assistant: “List SealedIn’s uncensored models with their current prices.” These tools supplement the host assistant; they do not replace its underlying model.

## Local client for private model calls

Requires Node.js 22 or later. The official npm package is [sealedin-mcp](https://www.npmjs.com/package/sealedin-mcp). Pin a version for reproducible setup:

```bash
claude mcp add --transport stdio sealedin -- npx -y sealedin-mcp@0.2.0
```

```json
{
  "mcpServers": {
    "sealedin": {
      "command": "npx",
      "args": [
        "-y",
        "sealedin-mcp@0.2.0"
      ]
    }
  }
}
```

Configure the key and inference limits locally as described below. Running npx directly starts a protocol server that waits on stdin, not an interactive chat.

## The tools your agent gets

- `sealedin_list_models`: live catalog, prices and route filters.
- `sealedin_get_model`: details for one exact public model ID.
- `sealedin_search_docs`: documentation excerpts with source URLs.
- `sealedin_read_docs`: paginated reference pages.
- `sealedin_get_balance`: spend and remaining credit; available with a local key.
- `sealedin_chat`: billable text inference; available only after explicit opt-in.

The official API, agent, privacy, trust and model guides are also exposed as MCP resources. An abliterated-route filter matches the catalog’s upstream names. It does not independently verify model weights; class failover can select another variant.

## Turn on inference when you need it

Use your MCP client’s local environment or secret configuration. Set `SEALEDIN_KEY` to your existing key and `SEALEDIN_ENABLE_INFERENCE=1` to expose the chat tool. Never paste the key into a conversation or tool argument. Restart the server after changing these settings.

- `SEALEDIN_MAX_CALLS`: attempted paid calls per process, default 1.
- `SEALEDIN_MAX_OUTPUT_TOKENS`: maximum requested output per call, default 1024.
- Every call requires an exact model ID, text messages and an explicit max_tokens value.
- One inference call at a time. No automatic retries, purchases or top-ups.

Input tokens also cost money. These limits are not a dollar cap, and restarting resets the call counter. The gateway enforces the key’s prepaid budget; use a separately funded key for a persistent spending boundary. Failed or cancelled submitted requests retain their call slot because they may have consumed credit. Allow your MCP host enough time for the catalog’s call timeout.

## Keep the privacy boundary clear

The local adapter sends inference directly to SealedIn. It opens no network listener, adds no telemetry and does not persist prompts, responses or keys. The public remote endpoint is hosted on Vercel and handles discovery only; hosting request metadata follows the hosting provider’s policy. Credentials are never sent to documentation pages, and HTTP redirects are refused.

Your MCP host and its assistant still receive the prompts and tool results. Their retention policies apply to that conversation. This adapter uses ordinary HTTPS and does not independently verify enclave attestation or the signed catalog. Read the [trust model](/trust.md) and [privacy policy](/privacy.md).

Source, configuration details and tests: [MCP README](https://github.com/sealedin/sealedin.github.io/tree/main/mcp). Direct SDK integration: [agent reference](/agents.md).
