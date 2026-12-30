#!/usr/bin/env node
// Writes the enclave's catalog and the bonus terms into the site: every region between <!-- catalog:NAME --> and
// <!-- /catalog:NAME --> in site/*.html, site/*.md and site/llms.txt, then llms-full.txt as the join of the twins.
// Usage: node tools/sync_catalog.mjs [--from catalog.json] [--bonus terms.json] [--site dir]
// Without --from it reads the live catalog, without --bonus the live bonus terms. Nothing is written unless every
// file renders. The catalog is required; without the bonus terms their regions stay as they are.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync, existsSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoveryPages, GENERATED } from './discovery.mjs';
import { codingAgentConfigs } from './coding-agents.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = createRequire(import.meta.url)(join(root, 'site/assets/catalog.js'));

// The order of the twins in llms-full.txt.
export const TWINS = ['index', 'agents', 'models', 'trust', 'terms', 'privacy', 'support', 'bonus', 'coins', 'key', 'claude-code', 'docs', 'blog', 'blog-key-balance-top-up', 'blog-gateway-december-2026', 'blog-gateway-v0-1-6',
  'blog-api-router', 'blog-openai-compatible-api-router', 'blog-uncensored-llm-api', 'blog-uncensored-llm-evaluation',
  'blog-private-ai-api-router', 'blog-attested-inference-verification'];

const REGION = /<!-- catalog:([a-z-]+) -->[\s\S]*?<!-- \/catalog:\1 -->/g;
const MARKER = /<!-- \/?catalog:[a-z-]+ -->/g;

// fill returns the text with every region rendered from its source in data ({ catalog, bonus }), as HTML or as
// Markdown. A region whose source is missing, or has no value for it, is left as it is.
export function fill(text, data, markdown) {
  const modelId = text.match(/<!-- model-id: ([A-Za-z0-9._\/-]+) -->/)?.[1];
  if (modelId) data = { ...data, catalog: { ...data.catalog, page_model_id: modelId } };
  const out = text.replace(REGION, (whole, name) => {
    const region = catalog.regions[name];
    if (!region) throw new Error(`unknown region ${name}`);
    const from = data[region.source];
    if (!from) return whole;
    const made = markdown ? region.md(from) : region.html(from);
    if (made === null) return whole;
    const body = markdown ? made : made.map(catalog.toHTML).join('\n');
    const pad = region.inline ? '' : markdown ? '\n\n' : '\n';
    return `<!-- catalog:${name} -->${pad}${body}${pad}<!-- /catalog:${name} -->`;
  });
  const want = (text.match(MARKER) || []).length;
  const got = (out.match(REGION) || []).length * 2;
  if (want !== got) throw new Error('a catalog marker has no pair');
  return out;
}

// sync renders every page of the site folder and returns the names of the files it changed.
// bonus is the terms of the bonus service, or nothing when they could not be read.
export function sync(site, c, bonus) {
  const problem = catalog.check(c);
  if (problem !== '') throw new Error(`catalog refused: ${problem}`);
  if (bonus && catalog.checkBonus(bonus) !== '') throw new Error(`bonus terms refused: ${catalog.checkBonus(bonus)}`);
  const data = { catalog: c, bonus };
  const generated = discoveryPages(c, readFileSync(join(site, 'agents.html'), 'utf8'));
  const files = new Map([...codingAgentConfigs(c)].map(([name, text]) => [join(site, name), text]));
  const removed = [];
  const names = new Set([...readdirSync(site), ...generated.keys()]);
  for (const name of [...names].sort()) {
    if (!/\.(html|md)$/.test(name) && name !== 'llms.txt') continue;
    const path = join(site, name);
    try {
      const current = existsSync(path) ? readFileSync(path, 'utf8') : '';
      if (current.includes(GENERATED) && !generated.has(name)) { removed.push(path); continue; }
      files.set(path, fill(generated.get(name) || current, data, !name.endsWith('.html')));
    } catch (err) {
      throw new Error(`${name}: ${err.message}`);
    }
  }
  files.set(join(site, 'llms-full.txt'), [...TWINS, 'skill', ...[...generated.keys()].filter(n => n.endsWith('.md')).map(n => n.slice(0, -3))].map((n) => files.get(join(site, `${n}.md`)).trim()).join('\n\n---\n\n') + '\n');
  const generatedSlugs = [...generated.keys()].filter(n => n.endsWith('.html')).map(n => n.slice(0, -5));
  const sitemapPath = join(site, 'sitemap.xml');
  let sitemap = readFileSync(sitemapPath, 'utf8').replace(/\s*<!-- discovery:start -->[\s\S]*?<!-- discovery:end -->/g, '');
  // No synthetic lastmod: catalog prices can change without a new upstream list date.
  const urls = generatedSlugs.map(slug => `  <url><loc>https://sealedin.ai/${slug}</loc></url>`).join('\n');
  sitemap = sitemap.replace('</urlset>', `<!-- discovery:start -->\n${urls}\n<!-- discovery:end -->\n</urlset>`);
  files.set(sitemapPath, sitemap);
  const llmsPath = join(site, 'llms.txt');
  let llms = files.get(llmsPath).replace(/\n<!-- discovery:start -->[\s\S]*?<!-- discovery:end -->\n?/g, '');
  llms = llms.trimEnd() + '\n\n<!-- discovery:start -->\n## API products and model pages\n' + generatedSlugs.map(slug => {
    const title = generated.get(slug + '.md').match(/^# (.+)$/m)[1];
    return `- [${title}](https://sealedin.ai/${slug}.md)`;
  }).join('\n') + '\n<!-- discovery:end -->\n';
  files.set(llmsPath, llms);
  const changed = [];
  for (const [path, text] of files) {
    if (existsSync(path) && readFileSync(path, 'utf8') === text) continue;
    writeFileSync(path, text);
    changed.push(path);
  }
  for (const path of removed) { unlinkSync(path); changed.push(path); }
  return changed;
}

async function load(from, url) {
  if (from) return JSON.parse(readFileSync(from, 'utf8'));
  const reply = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!reply.ok) throw new Error(`${url} answered ${reply.status}`);
  return reply.json();
}

// The bonus service runs apart from the enclave and may be down: then its regions keep what they say.
async function loadBonus(from) {
  try {
    const terms = await load(from, catalog.BONUS_URL);
    const problem = catalog.checkBonus(terms);
    if (problem !== '') throw new Error(`terms refused: ${problem}`);
    return terms;
  } catch (err) {
    console.error(`catalog: bonus terms not applied: ${err.message}`);
    return undefined;
  }
}

async function main(args) {
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const c = await load(option('--from'), catalog.URL);
  const changed = sync(option('--site') || join(root, 'site'), c, await loadBonus(option('--bonus')));
  console.log(changed.length === 0 ? 'catalog: site is current' : `catalog: wrote ${changed.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`catalog: ${err.message}`);
    process.exit(1);
  });
}
