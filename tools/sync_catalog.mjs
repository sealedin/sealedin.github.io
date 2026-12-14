#!/usr/bin/env node
// Writes the enclave's catalog into the site: every region between <!-- catalog:NAME --> and
// <!-- /catalog:NAME --> in site/*.html and site/*.md, then llms-full.txt as the join of the twins.
// Usage: node tools/sync_catalog.mjs [--from catalog.json] [--site dir]
// Without --from it reads the live catalog. Nothing is written unless every file renders.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = createRequire(import.meta.url)(join(root, 'site/assets/catalog.js'));

// The order of the twins in llms-full.txt.
export const TWINS = ['index', 'agents', 'models', 'trust', 'terms', 'privacy', 'support', 'bonus', 'coins', 'claude-code', 'docs', 'blog',
  'blog-api-router', 'blog-openai-compatible-api-router', 'blog-uncensored-llm-api', 'blog-uncensored-llm-evaluation',
  'blog-private-ai-api-router', 'blog-attested-inference-verification'];

const REGION = /<!-- catalog:([a-z-]+) -->[\s\S]*?<!-- \/catalog:\1 -->/g;
const MARKER = /<!-- \/?catalog:[a-z-]+ -->/g;

// fill returns the text with every region rendered from the catalog c, as HTML or as Markdown.
export function fill(text, c, markdown) {
  const out = text.replace(REGION, (_, name) => {
    const region = catalog.regions[name];
    if (!region) throw new Error(`unknown region ${name}`);
    const body = markdown ? region.md(c) : region.html(c).map(catalog.toHTML).join('\n');
    const pad = region.inline ? '' : markdown ? '\n\n' : '\n';
    return `<!-- catalog:${name} -->${pad}${body}${pad}<!-- /catalog:${name} -->`;
  });
  const want = (text.match(MARKER) || []).length;
  const got = (out.match(REGION) || []).length * 2;
  if (want !== got) throw new Error('a catalog marker has no pair');
  return out;
}

// sync renders every page of the site folder and returns the names of the files it changed.
export function sync(site, c) {
  const problem = catalog.check(c);
  if (problem !== '') throw new Error(`catalog refused: ${problem}`);
  const files = new Map();
  for (const name of readdirSync(site).sort()) {
    if (!/\.(html|md)$/.test(name)) continue;
    const path = join(site, name);
    try {
      files.set(path, fill(readFileSync(path, 'utf8'), c, name.endsWith('.md')));
    } catch (err) {
      throw new Error(`${name}: ${err.message}`);
    }
  }
  files.set(join(site, 'llms-full.txt'), TWINS.map((n) => files.get(join(site, `${n}.md`)).trim()).join('\n\n---\n\n') + '\n');
  const changed = [];
  for (const [path, text] of files) {
    if (readFileSync(path, 'utf8') === text) continue;
    writeFileSync(path, text);
    changed.push(path);
  }
  return changed;
}

async function load(from) {
  if (from) return JSON.parse(readFileSync(from, 'utf8'));
  const reply = await fetch(catalog.URL, { signal: AbortSignal.timeout(20000) });
  if (!reply.ok) throw new Error(`catalog answered ${reply.status}`);
  return reply.json();
}

async function main(args) {
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const changed = sync(option('--site') || join(root, 'site'), await load(option('--from')));
  console.log(changed.length === 0 ? 'catalog: site is current' : `catalog: wrote ${changed.join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`catalog: ${err.message}`);
    process.exit(1);
  });
}
