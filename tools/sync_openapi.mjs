#!/usr/bin/env node
// Copies the API description from the gateway repository, where it is kept next to the routes it describes,
// into site/openapi.json, with the reviewed inference documentation overlay. Usage: node tools/sync_openapi.mjs [--from file.json] [--site dir]
// A reply that is not an API description is refused and the committed copy stays.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const OVERLAY = join(root, 'docs/openapi-inference.patch.json');

export const SOURCE = 'https://raw.githubusercontent.com/sealedin/gateway/main/docs/openapi.json';

// described returns the text when it is a JSON API description, and throws otherwise.
export function described(text) {
  const doc = JSON.parse(text);
  if (!doc || typeof doc.openapi !== 'string' || !doc.paths || typeof doc.paths !== 'object' || Object.keys(doc.paths).length === 0) {
    throw new Error('not an API description');
  }
  return text;
}

// JSON Merge Patch keeps unrelated gateway routes and future fields intact.
export function mergePatch(base, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return structuredClone(patch);
  const out = base && typeof base === 'object' && !Array.isArray(base) ? structuredClone(base) : {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = mergePatch(out[key], value);
  }
  return out;
}

export function enrich(text, patch = JSON.parse(readFileSync(OVERLAY, 'utf8'))) {
  const source = JSON.parse(described(text));
  for (const [path, methods] of Object.entries(patch.paths || {})) {
    if (!source.paths[path]) throw new Error(`overlay route no longer exists upstream: ${path}`);
    for (const method of Object.keys(methods)) {
      if (!source.paths[path][method]) throw new Error(`overlay operation no longer exists upstream: ${method} ${path}`);
    }
  }
  const doc = mergePatch(source, patch);
  doc['x-sealedin-documentation'] = {
    source: SOURCE,
    overlay: 'https://github.com/sealedin/sealedin.github.io/blob/main/docs/openapi-inference.patch.json',
    reviewed: '2026-12-19',
    scope: 'Inference request, response and streaming documentation. Does not change server behavior or establish per-model feature support.'
  };
  return JSON.stringify(doc, null, 2) + '\n';
}

async function main(args) {
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const target = join(option('--site') || join(root, 'site'), 'openapi.json');
  let text;
  if (option('--from')) {
    text = readFileSync(option('--from'), 'utf8');
  } else {
    const reply = await fetch(SOURCE, { signal: AbortSignal.timeout(20000) });
    if (!reply.ok) throw new Error(`${SOURCE} answered ${reply.status}`);
    text = await reply.text();
  }
  text = enrich(text);
  if (readFileSync(target, 'utf8') === text) return console.log('openapi: site is current');
  writeFileSync(target, text);
  console.log('openapi: wrote site/openapi.json');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).catch((err) => {
    console.error(`openapi: ${err.message}`);
    process.exit(1);
  });
}
