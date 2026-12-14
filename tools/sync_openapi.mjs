#!/usr/bin/env node
// Copies the API description from the gateway repository, where it is kept next to the routes it describes,
// into site/openapi.json. Usage: node tools/sync_openapi.mjs [--from file.json] [--site dir]
// A reply that is not an API description is refused and the committed copy stays.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SOURCE = 'https://raw.githubusercontent.com/sealedin/gateway/main/docs/openapi.json';

// described returns the text when it is a JSON API description, and throws otherwise.
export function described(text) {
  const doc = JSON.parse(text);
  if (!doc || typeof doc.openapi !== 'string' || !doc.paths || typeof doc.paths !== 'object' || Object.keys(doc.paths).length === 0) {
    throw new Error('not an API description');
  }
  return text;
}

async function main(args) {
  const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const target = join(option('--site') || join(root, 'site'), 'openapi.json');
  let text;
  if (option('--from')) {
    text = readFileSync(option('--from'), 'utf8');
  } else {
    const reply = await fetch(SOURCE, { signal: AbortSignal.timeout(20000) });
    if (!reply.ok) throw new Error(`${SOURCE} answered ${reply.status}`);
    text = await reply.text();
  }
  described(text);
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
