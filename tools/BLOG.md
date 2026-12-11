# Blog maintenance

The published website is static; no build or runtime dependencies are introduced.

`refresh_blog.py` generates six original diagram covers with Pillow and applies the blog enhancement to unenhanced HTML. It is idempotent for the page changes; running it again rebuilds the images and LLM text. The artwork uses macOS system fonts (Arial Narrow Bold, Courier New Bold, Arial), rasterized into the delivered images. Font files are not redistributed. Edit HTML and Markdown twins together for later prose changes.

Install the pinned packages in `requirements-blog.txt` in a virtual environment. Run `python tools/audit_blog.py` before publishing. The audit checks canonical URLs, sitemap entries, internal links and anchors, image dimensions, social previews, article microdata, CSP script hashes and diagram/Markdown parity. Run `node --check site/assets/blog.js` for JavaScript syntax.

Local preview: `python3 -m http.server 4173 --directory site`. Use `.html` URLs locally. Production GitHub Pages serves extensionless URLs.

Manual checks: desktop and 320/390 px layouts, keyboard controls, workload routing, stream replay/stop, all four matrix quadrants, both benchmark metrics, privacy checkboxes, verification HOLD/PASS, reduced-motion preference, calculator positive/empty/zero/invalid inputs, code-copy result. Animations only run on interaction and stream playback stops after one pass. Diagram text remains available without JavaScript. No calculator inputs leave the device; the existing site analytics are unchanged.

`visual_blog.py` generates the six content-specific interactive labs and twelve original SVG diagrams. Run it after changes to its diagram content, then run the audit. It updates HTML, Markdown twins and `llms-full.txt` together. The labs use local CSS and JavaScript with no API calls. Also run `node --check site/assets/blog-visuals.js`.
