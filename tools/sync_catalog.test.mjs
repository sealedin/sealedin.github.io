import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import { cpSync, mkdtempSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fill, sync } from './sync_catalog.mjs';
import { described } from './sync_openapi.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const catalog = createRequire(import.meta.url)('../site/assets/catalog.js');
const data = (name) => JSON.parse(readFileSync(join(here, 'testdata', name), 'utf8'));
// The catalog as the enclave serves it today, and as it will: the second is made up from the agreed shape.
const live = () => data('catalog.json');
const next = () => data('catalog-v3-synthetic.json');
const terms = () => data('bonus-terms-synthetic.json');
const REGIONS = /<!-- catalog:([a-z-]+) -->[\s\S]*?<!-- \/catalog:\1 -->/g;
const model = (over) => ({ id: 'chutes/a/B-TEE', provider: 'chutes', input_usd_per_mtok: '1', output_usd_per_mtok: '2', ...over });
const one = (over) => ({ list_as_of: '2026-12-14', models: [model(over)] });

function copyOfSite() {
  const dir = mkdtempSync(join(tmpdir(), 'site-'));
  cpSync(join(here, '../site'), dir, { recursive: true });
  return dir;
}

test('the committed site is what the fixture catalog renders', () => {
  assert.deepEqual(sync(copyOfSite(), live()), []);
});

test('a changed catalog reaches pages, twins and llms-full.txt, and a second run writes nothing', () => {
  const dir = copyOfSite();
  const c = live();
  c.models = c.models.filter((m) => m.id !== 'chutes/moonshotai/Kimi-K3-TEE');
  c.models[0].output_usd_per_mtok = '7.77';
  c.list_as_of = '2027-01-02';
  const changed = sync(dir, c).map((p) => p.slice(dir.length + 1)).sort();
  assert.deepEqual(changed, ['agents.html', 'agents.md', 'claude-code.html', 'claude-code.md', 'index.html', 'index.md', 'llms-full.txt', 'models.html', 'models.md']);
  for (const name of ['models.html', 'models.md', 'agents.html', 'agents.md', 'index.html', 'index.md', 'llms-full.txt']) {
    const text = readFileSync(join(dir, name), 'utf8');
    assert.ok(!text.includes('Kimi-K3'), `${name} still lists the removed model`);
    assert.ok(text.includes('7.77'), `${name} lacks the new price`);
  }
  assert.ok(readFileSync(join(dir, 'models.md'), 'utf8').includes('# <!-- catalog:count-cap -->Thirteen<!-- /catalog:count-cap --> models.'));
  assert.ok(readFileSync(join(dir, 'agents.md'), 'utf8').includes('2027-01-02'));
  assert.deepEqual(sync(dir, c), []);
});

test('agents.html and agents.md carry the same list', () => {
  const region = /<!-- catalog:agents-models -->([\s\S]*?)<!-- \/catalog:agents-models -->/;
  const html = readFileSync(join(here, '../site/agents.html'), 'utf8').match(region)[1];
  const md = readFileSync(join(here, '../site/agents.md'), 'utf8').match(region)[1];
  assert.equal(html, md);
});

test('every hook in a page names a region with a marker pair inside it', () => {
  for (const name of readdirSync(join(here, '../site')).filter((n) => n.endsWith('.html'))) {
    const text = readFileSync(join(here, '../site', name), 'utf8');
    for (const [, region, inner] of text.matchAll(/data-catalog="([^"]*)"[^>]*>(<!-- catalog:([a-z-]+) -->)?/g)) {
      assert.ok(catalog.regions[region], `${name}: unknown region ${region}`);
      assert.equal(inner, `<!-- catalog:${region} -->`, `${name}: hook ${region} without its marker`);
    }
  }
});

test('a catalog that cannot be shown is refused and nothing is written', () => {
  const bad = [
    {}, { list_as_of: '2026-12-14', models: [] }, { ...one(), list_as_of: 'today' },
    one({ id: 'a<b' }), one({ id: 'a b' }), one({ input_usd_per_mtok: '1e3' }), one({ output_usd_per_mtok: '<b>' }),
    one({ provider: 'Chutes!' }), one({ provider: 'class' }), one({ members: [{ provider: 'chutes', upstream_id: 'x' }] }),
    one({ provider: 'class', members: [{ provider: 'chutes', upstream_id: 'x|y' }] }),
    { list_as_of: '2026-12-14', models: [model(), model()] },
  ];
  for (const c of bad) assert.notEqual(catalog.check(c), '', JSON.stringify(c));
  const dir = copyOfSite();
  const before = readFileSync(join(dir, 'models.html'), 'utf8');
  assert.throws(() => sync(dir, one({ id: 'a<b' })), /catalog refused/);
  assert.equal(readFileSync(join(dir, 'models.html'), 'utf8'), before);
});

test('an unknown region or a marker without its pair stops the run before any write', () => {
  assert.throws(() => fill('<!-- catalog:nope -->x<!-- /catalog:nope -->', { catalog: live() }, false), /unknown region nope/);
  assert.throws(() => fill('<!-- catalog:count -->x', { catalog: live() }, false), /no pair/);
  const dir = copyOfSite();
  const before = readFileSync(join(dir, 'agents.md'), 'utf8');
  writeFileSync(join(dir, 'trust.md'), readFileSync(join(dir, 'trust.md'), 'utf8') + '\n<!-- catalog:count -->x\n');
  const c = live();
  c.list_as_of = '2027-01-02';
  assert.throws(() => sync(dir, c), /trust\.md/);
  assert.equal(readFileSync(join(dir, 'agents.md'), 'utf8'), before);
});

test('markup is escaped and a provider the site does not know is shown under its own name', () => {
  assert.equal(catalog.toHTML({ tag: 'b', style: 'a"b', attrs: { x: '<' }, children: ['<i>&'] }), '<b x="&lt;" style="a&quot;b">&lt;i&gt;&amp;</b>');
  const c = one({ id: 'newone/x/Y-TEE', provider: 'newone' });
  assert.ok(catalog.regions['models-table'].md(c).startsWith('### newone\n'));
  assert.equal(catalog.label(c.models[0]), 'Y');
  assert.equal(catalog.label({ id: 'chutes/coder3101/gemma-4-31B-it-heretic-TEE' }), 'Gemma-4-31B Heretic');
  assert.equal(catalog.label({ id: 'chutes/acme/New-Model-TEE' }), 'New-Model');
});

// A stand-in for the browser: enough of the DOM to run the page script and read back what it built.
function page(names, reply) {
  const node = (tag) => ({
    tag, attrs: {}, style: {}, children: [],
    setAttribute(k, v) { this.attrs[k] = v; },
    getAttribute(k) { return this.attrs[k]; },
    appendChild(c) { this.children.push(c); },
    replaceChildren(...c) { this.children = c; },
  });
  const html = (n) => (typeof n === 'string' ? catalog.toHTML(n)
    : catalog.toHTML({ tag: n.tag, attrs: n.attrs, style: n.style.cssText, children: [] }).replace(`</${n.tag}>`, n.children.map(html).join('') + `</${n.tag}>`));
  const hooks = names.map((name) => {
    const hook = node('div');
    hook.attrs['data-catalog'] = name;
    hook.children = ['as built'];
    return hook;
  });
  const context = {
    document: { querySelectorAll: () => hooks, createElement: node, createTextNode: (s) => s },
    fetch: async (url) => (typeof reply === 'function' ? reply(url) : reply),
    window: {},
  };
  vm.runInNewContext(readFileSync(join(here, '../site/assets/catalog.js'), 'utf8'), context);
  return { hooks, window: context.window, shown: (i) => hooks[i].children.map(html).join('\n') };
}

const settled = () => new Promise((done) => setTimeout(done, 10));

test('in the browser every hook shows what the generator writes for the live catalog', async () => {
  const names = Object.keys(catalog.regions);
  for (const c of [live(), next()]) {
    const from = { catalog: c, bonus: terms() };
    const p = page(names, async (url) => ({ ok: true, json: async () => (url === catalog.BONUS_URL ? from.bonus : from.catalog) }));
    await settled();
    names.forEach((name, i) => {
      const region = catalog.regions[name];
      const nodes = region.html(from[region.source]);
      assert.equal(p.shown(i), nodes === null ? 'as built' : nodes.map(catalog.toHTML).join('\n'), name);
    });
    assert.deepEqual(p.window.sealedinLimits, c.limits);
  }
});

test('in the browser a source that does not answer leaves its regions and the other source still shows', async () => {
  const p = page(['bonus-usd', 'count'], async (url) => (url === catalog.BONUS_URL ? { ok: false, status: 404 } : { ok: true, json: async () => live() }));
  await settled();
  assert.deepEqual(p.hooks.map((h) => h.children), [['as built'], ['fourteen']]);
});

test('in the browser a failed fetch or a refused catalog leaves the page as built', async () => {
  for (const reply of [{ ok: false, status: 502 }, { ok: true, json: async () => one({ id: '<script>' }) }]) {
    const p = page(['models-table', 'count'], reply);
    await settled();
    assert.deepEqual(p.hooks.map((h) => h.children), [['as built'], ['as built']]);
  }
});

test('the regions that existed before the new fields render from today\'s catalog exactly as they did', () => {
  const golden = data('v2-regions.json');
  for (const [name, want] of Object.entries(golden)) {
    const text = fill(readFileSync(join(here, '../site', name), 'utf8'), { catalog: live() }, name.endsWith('.md'));
    const made = text.match(REGIONS).filter((r) => want.some((w) => w.slice(0, w.indexOf('-->')) === r.slice(0, r.indexOf('-->'))));
    assert.deepEqual(made, want, name);
  }
});

test('today\'s catalog, which has no limits, counts of uncensored models or bonus terms, leaves those regions as typed', () => {
  const typed = 'A <!-- catalog:limit-parallel -->7<!-- /catalog:limit-parallel --> B <!-- catalog:uncensored-among -->some<!-- /catalog:uncensored-among --> C <!-- catalog:bonus-usd -->3<!-- /catalog:bonus-usd -->';
  assert.equal(fill(typed, { catalog: live() }, true), typed);
  assert.equal(fill(typed, { catalog: live() }, false), typed);
  assert.equal(fill(typed, { catalog: next() }, true), typed.replace('>7<', '>10<').replace('>some<', '>four of them uncensored<'));
  assert.equal(fill(typed, { catalog: live(), bonus: terms() }, true), typed.replace('>3<', '>10<'));
});

test('the coming catalog shows names, limits, sizes, marks and counts, and a second run writes nothing', () => {
  const dir = copyOfSite();
  const c = next();
  c.models.find((m) => m.id === 'chutes/zai-org/GLM-5.2-TEE').name = 'Renamed Model';
  c.limits.parallel_requests = 12;
  c.limits.request_body_bytes = 16 * 1048576;
  c.limits.call_timeout_seconds = 300;
  c.limits.min_purchase_usd = '7.5';
  c.list_sources[1].as_of = '2027-02-03';
  sync(dir, c, { ...terms(), budget_usd: 15, min_followers: 25 });
  const read = (name) => readFileSync(join(dir, name), 'utf8');
  assert.ok(read('models.md').includes('| Renamed Model `chutes/zai-org/GLM-5.2-TEE` | 1M | 64K | 1.25 / 3.95 |'));
  assert.ok(read('models.md').includes('| Gemma-4-31B Heretic `chutes/coder3101/gemma-4-31B-it-heretic-TEE` (uncensored) |'));
  assert.ok(!read('models.md').includes('Uncensored `qwen3.8-27b-uncensored` (uncensored)'));
  assert.ok(read('models.html').includes('Context 256K, output up to 64K'));
  assert.ok(read('models.md').includes('Prices as of <!-- catalog:list-date -->2027-02-03<!-- /catalog:list-date -->'));
  assert.ok(read('index.md').includes('four of them uncensored'));
  assert.ok(read('index.md').includes('Four uncensored models'));
  assert.ok(read('index.html').includes('>Renamed Model</span>'));
  assert.ok(read('agents.md').includes('  context 1M, max output 384K'));
  assert.ok(read('agents.md').includes('-->7.5<!--'));
  assert.equal(read('agents.html').match(/<!-- catalog:agents-models -->([\s\S]*?)<!-- \/catalog:agents-models -->/)[1],
    read('agents.md').match(/<!-- catalog:agents-models -->([\s\S]*?)<!-- \/catalog:agents-models -->/)[1]);
  assert.ok(read('docs.md').includes('more than <!-- catalog:limit-parallel -->12<!-- /catalog:limit-parallel --> requests'));
  assert.ok(read('docs.md').includes('at most <!-- catalog:limit-body-mib -->16<!-- /catalog:limit-body-mib --> MiB'));
  assert.ok(read('skill.md').includes('Allow <!-- catalog:limit-call-minutes -->5<!-- /catalog:limit-call-minutes --> minutes'));
  assert.ok(read('trust.md').includes('are <!-- catalog:upstreams-and -->Chutes and NEAR AI Cloud<!-- /catalog:upstreams-and -->.'));
  assert.ok(read('bonus.md').includes('with <!-- catalog:bonus-usd -->15<!-- /catalog:bonus-usd --> USD'));
  assert.ok(read('bonus.html').includes('-->25<!-- /catalog:bonus-followers -->'));
  assert.ok(read('llms.txt').includes('-->15<!-- /catalog:bonus-usd --> USD'));
  assert.ok(read('llms-full.txt').includes('-->12<!-- /catalog:limit-parallel -->'));
  assert.deepEqual(sync(dir, c, { ...terms(), budget_usd: 15, min_followers: 25 }), []);
});

test('token counts are written in binary units', () => {
  const cases = { 448: '448', 16384: '16K', 65535: '64K', 65536: '64K', 131072: '128K', 262144: '256K', 393216: '384K', 1048576: '1M', 1500000: '1.4M', 2097152: '2M' };
  for (const [n, want] of Object.entries(cases)) assert.equal(catalog.tokens(Number(n)), want);
});

test('new fields of the wrong kind, and bonus terms that cannot be shown, are refused', () => {
  const bad = [
    one({ name: '<b>' }), one({ name: 'a|b' }), one({ name: 7 }), one({ uncensored: 'yes' }), one({ max_input_tokens: '1M' }), one({ max_output_tokens: 0 }),
    { ...one(), limits: [] }, { ...one(), limits: { min_purchase_usd: 5 } }, { ...one(), limits: { parallel_requests: '10' } },
    { models: one().models, list_sources: [] }, { models: one().models, list_sources: [{ provider: 'chutes', url: 'javascript:1', as_of: '2026-12-14' }] },
    { models: one().models, list_sources: [{ provider: 'chutes', url: 'https://a.example/x', as_of: 'today' }] },
  ];
  for (const c of bad) assert.notEqual(catalog.check(c), '', JSON.stringify(c));
  assert.equal(catalog.check(next()), '');
  assert.equal(catalog.checkBonus(terms()), '');
  for (const t of [null, {}, { ...terms(), budget_usd: '10' }, { ...terms(), max_keys: 1.5 }, { ...terms(), min_followers: -1 }]) assert.notEqual(catalog.checkBonus(t), '');
  const dir = copyOfSite();
  assert.throws(() => sync(dir, live(), { ...terms(), max_keys: 'many' }), /bonus terms refused/);
});

test('only an API description replaces the copy of it', () => {
  assert.throws(() => described('<html>'));
  assert.throws(() => described('{"paths": {}}'));
  assert.throws(() => described('{"openapi": "3.1.0", "paths": {}}'));
  assert.equal(described('{"openapi": "3.1.0", "paths": {"/v1/x": {}}}'), '{"openapi": "3.1.0", "paths": {"/v1/x": {}}}');
  described(readFileSync(join(here, '../site/openapi.json'), 'utf8'));
});
