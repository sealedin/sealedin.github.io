# Blog maintenance

The published website is static. No npm build, TypeScript step or runtime dependencies are introduced.

## Source-reviewed editorial revision

`editorial/research-2026-12-11.md` maps claims to the pinned gateway revision and records research limits. Edit `editorial/attested-inference.html` and `editorial/verification-flow.html` for the main article, then run `python tools/editorial/update_blog.py`. It refreshes HTML, Markdown twins, the TOC, source links, offline syntax highlighting and LLM text. Supporting article research notes and mobile diagram equivalents are in the updater and `mobile_diagrams.py`; existing prose stays in their HTML files.

`site/assets/blog-editorial.css` supplies the shared editorial layout. `blog-verification.js` only sequences an explanatory figure; no cryptography, requests, storage or telemetry run in that figure. It pauses outside the viewport, in a hidden tab, on explicit pause and for reduced motion. Static success/failure descriptions remain present. `blog-visuals.js` retains only the clearly illustrative benchmark comparison. Calculator inputs stay local; existing analytics are unchanged.

`editorial/cover.py` renders the attestation article's key-binding cover. `blog_covers.py` records the other five content-specific covers. Artwork uses macOS system fonts rasterized into delivered images; no font files are redistributed. Do not run legacy `visual_blog.py` or `refresh_blog.py` on this revision: they represent superseded designs.

## Validation

Install pinned packages from `requirements-blog.txt` in a virtual environment. Run:

```sh
python tools/editorial/update_blog.py
python tools/audit_blog.py
node --check site/assets/blog.js
node --check site/assets/blog-visuals.js
node --check site/assets/blog-verification.js
node tools/editorial/test_animation.cjs
git diff --check
```

The audit checks canonical URLs, sitemap entries, internal links and anchors, image dimensions, social previews, article microdata, CSP script hashes and diagram/Markdown parity. The animation test checks sequence, failure boundary and lifecycle pauses.

Preview with `python3 -m http.server 4173 --directory site`. Use `.html` URLs locally; production GitHub Pages serves extensionless URLs. Inspect desktop and 320/390 px layouts, keyboard navigation, pause/resume, benchmark metrics, calculator inputs, code copying, reduced motion and disabled JavaScript. Check the browser console and distinguish existing third-party analytics failures from first-party errors. Preserve existing CSP/analytics snippets and article URLs.
