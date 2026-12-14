---
purpose: Overview of the SealedIn static site and how it is deployed on GitHub Pages
---

# SealedIn site

Plain static site in `site/`. Each page has a Markdown twin next to it, and `agents.html` and `agents.md` carry the same text.

The model list, prices, model count and list date come from the catalog the enclave signs at `https://api.sealedin.ai/v1/catalog`. `node tools/sync_catalog.mjs` writes them into the marked regions of the pages, the twins and `llms-full.txt` (`--from file.json` reads a saved catalog instead); `site/assets/catalog.js` is the renderer, and in the browser it refreshes the same regions from the live catalog. The limits and the upstream names come from the same catalog, the follower bonus terms from the bonus service (`--bonus file.json` reads saved terms; when the service does not answer its regions stay as they are), and `site/openapi.json` is copied from the gateway repository by `node tools/sync_openapi.mjs`. Tests: `node --test tools/sync_catalog.test.mjs`. Needs Node 20 or later, no packages.

Preview: `python3 -m http.server 4173 --directory site`. Page addresses without `.html` work only on GitHub Pages.

Deploy: `.github/workflows/pages.yml` writes the catalog and the bonus terms into the pages, copies the API description and publishes `site/`, on push to `main` and every six hours. If the catalog does not answer, the committed copy is published.

## License

Code: MIT (`LICENSE`). Fonts: SIL OFL 1.1 (`site/assets/fonts/LICENSE.txt`).

Vendored: `site/assets/qrcode.js` is `dist/qrcode.js` of qrcode-generator 2.0.4 from npm, unmodified (https://github.com/kazuhikoarase/qrcode-generator, MIT, `site/assets/qrcode.LICENSE.txt`), SHA-256 `79ec86f82856005b1c887905cfccfcfbec3821ca61c7fd5a952faa5f778f791c`.
