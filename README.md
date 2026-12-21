---
purpose: Overview of the SealedIn static site and how it is deployed on GitHub Pages
---

# SealedIn site

Plain static site in `site/`. Each page has a Markdown twin next to it, and `agents.html` and `agents.md` carry the same text.

The model list, prices, model count and list date come from the catalog the enclave signs at `https://api.sealedin.ai/v1/catalog`. `node tools/sync_catalog.mjs` writes them into the marked regions of the pages, the twins and `llms-full.txt` (`--from file.json` reads a saved catalog instead); `site/assets/catalog.js` is the renderer, and in the browser it refreshes the same regions from the live catalog. The limits and the upstream names come from the same catalog, the follower bonus terms from the bonus service (`--bonus file.json` reads saved terms; when the service does not answer its regions stay as they are), and `site/openapi.json` is assembled by `node tools/sync_openapi.mjs` from the gateway repository plus the reviewed inference documentation in `docs/openapi-inference.patch.json`. Tests: `node --test tools/*.test.mjs`. Needs Node 20 or later, no packages.

Preview: `python3 tools/preview.py`, then open `http://127.0.0.1:4183/uncensored-ai-api`. The preview resolves clean page URLs and blocks remote analytics and catalog refresh; it shows the generated snapshot.

Deploy: `.github/workflows/pages.yml` writes the catalog and the bonus terms into the pages, copies the API description and publishes `site/`, on push to `main` and every six hours. If the catalog does not answer, the committed copy is published.

## License

Code: MIT (`LICENSE`). Fonts: SIL OFL 1.1 (`site/assets/fonts/LICENSE.txt`).

Vendored: `site/assets/qrcode.js` is `dist/qrcode.js` of qrcode-generator 2.0.4 from npm, unmodified (https://github.com/kazuhikoarase/qrcode-generator, MIT, `site/assets/qrcode.LICENSE.txt`), SHA-256 `79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c`.

## SEO product and model pages

`tools/discovery.mjs` generates `/uncensored-ai-api`, `/abliterated-ai-api` and one stable `/model-...` page per exact public catalog ID. Edit the content tree there, not the generated HTML/Markdown files. `sync_catalog.mjs` regenerates both formats, adds their canonical URLs to the sitemap and their Markdown links to `llms.txt`, then includes them and `skill.md` in `llms-full.txt`. Retired generated model pages are removed along with their discovery links. All model facts come from the catalog; individual model facts and directory cards also refresh in the browser through `catalog.js`. If the live catalog fails, publishing retains the last complete committed snapshot.

The shared page styles are in `site/assets/discovery.css`. Each generated page has a canonical, Markdown alternate and CSP-authorized JSON-LD breadcrumbs. Main and model index links lead to the two products.

Edit `site/agents.md`, run `node tools/render_agents.mjs`, then sync the catalog. The rendered agent reference preserves the same text. Existing-key onboarding comes first; wallet purchase is optional and separately budgeted.

The upstream OpenAPI base remains `sealedin/gateway:docs/openapi.json`. The website applies `docs/openapi-inference.patch.json` with JSON Merge Patch to supply typed inference requests, responses, SSE events and errors. The overlay changes documentation only; other gateway routes and fields continue to sync. If an overlaid operation disappears upstream, synchronization fails rather than recreating it. `x-sealedin-documentation` records the source, overlay and review date. Keep the overlay in step with the gateway contract; after the upstream adopts these definitions, remove the redundant overlay entries. Never edit `site/openapi.json` directly.

To regenerate from a local gateway source: `node tools/sync_openapi.mjs --from /path/to/gateway/docs/openapi.json`. Without `--from`, the tool fetches the gateway main branch. If the upstream cannot be read, the Pages workflow preserves the last generated copy, including the overlay.

## MCP server

SealedIn is a private AI router with no account, email or registration required. Access uncensored models and routes to abliterated models through OpenAI-compatible and Anthropic-compatible APIs, using a prepaid key for inference.

The inference gateway runs inside Intel TDX, terminates TLS inside the enclave and encrypts requests to CPU/GPU environments whose attestation it checks. The public catalog needs no key. Hardware, upstream deployment and documented beta access assumptions remain part of the trust model.

Remote MCP provides public model, pricing and documentation discovery without a key. The local npm client additionally supports balance lookup and explicitly enabled, bounded inference with a prepaid SealedIn key. The remote discovery endpoint never accepts keys or performs inference.

The MCP adapter uses HTTPS and does not independently verify attestation. Privacy also depends on the documented hardware and upstream trust assumptions and the data handling of your connected AI assistant.

- Remote Streamable HTTP endpoint: `https://sealedin-mcp.vercel.app/mcp` (no authentication).
- Official npm client: `npx -y sealedin-mcp@0.2.0` (Node.js 22+).
- [Connection instructions and privacy boundaries](https://sealedin.ai/mcp).
- [SealedIn MCP on Glama](https://glama.ai/mcp/servers/sealedin/sealedin.github.io).
- Registry metadata: `server.json`. The manually dispatched `Publish MCP Registry listing` workflow publishes the remote connection using GitHub OIDC. The npm install is documented on the linked setup page; the registry entry does not declare an npm package until its release includes the registry ownership marker.

The local stdio server is in `mcp/`. Install with `npm ci --prefix mcp --ignore-scripts`, run `npm test --prefix mcp`, and follow `mcp/README.md` to connect a client. Public discovery works without a key; inference is opt-in. The setup page at `/mcp` is generated by `tools/discovery.mjs` alongside the product pages.

[![AllMCPs Verified](https://allmcps.com/api/badge/sealedin-private-ai-uncensored-abliterated-models)](https://allmcps.com/mcp/sealedin-private-ai-uncensored-abliterated-models?verify=f0606237-1317-4035-9a00-9e3dee96685a)

## Coding agents

[Connect coding agents](site/coding-agents.md) covers Goose, Pi, Continue, Cline, OpenCode, Kilo and Crush. Downloadable configurations are generated from the same public catalog as the model pages, with reviewed route capabilities and no embedded credentials. See [maintenance and validation notes](docs/coding-agents.md).
