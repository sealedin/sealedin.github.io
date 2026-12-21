import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {estimate} from '../site/assets/model-math.mjs';
import {examples,notes} from './model-experience.mjs';
import {discoveryPages} from './discovery.mjs';
const c=JSON.parse(readFileSync(new URL('./testdata/catalog.json',import.meta.url)));
const shell=readFileSync(new URL('../site/agents.html',import.meta.url),'utf8');
test('calculator uses separate rates, respects limits and rejects malformed input',()=>{
 const m={input_usd_per_mtok:'2',output_usd_per_mtok:'8',max_input_tokens:10000,max_output_tokens:1000};
 assert.deepEqual(estimate(m,1000,250,10,300),{request:.004,daily:.04,monthly:1.2});
 for(const a of [[-1,2,1,1],[1.5,2,1,1],[10001,2,1,1],[1,1001,1,1],[NaN,2,1,1],[1,2,Infinity,1],[1,2,1,1.5]])assert.throws(()=>estimate(m,...a));
 assert.deepEqual(estimate(m,0,0,0,0),{request:0,daily:0,monthly:0});
});
test('every existing route has distinct reviewed editorial and executable bounded examples',()=>{
 const seen=new Set();
 for(const m of c.models){const n=notes(m);assert.ok(n.reviewed,m.id);assert.ok(!seen.has(n.overview));seen.add(n.overview);
 const samples=examples(m,c);assert.equal(Object.keys(samples).length,5);
 const payload=JSON.parse(samples.cURL.match(/-d '([\s\S]*)'/)[1]);
 assert.equal(payload.model,m.id);assert.equal(payload.max_tokens,256);assert.equal(payload.messages[0].content,n.prompt);
 assert.ok(samples.Python.includes('max_retries=0'));assert.ok(samples.JavaScript.includes('maxRetries: 0'));
 }
});
test('all model pages retain semantic content without JavaScript and share data with markdown',()=>{
 const pages=discoveryPages(c,shell);const titles=new Set(),descriptions=new Set();
 for(const [file,html] of pages){if(!file.startsWith('model-')||!file.endsWith('.html'))continue;
 const md=pages.get(file.replace('.html','.md'));const title=html.match(/<title>(.*?)<\/title>/)[1];assert.ok(!titles.has(title));titles.add(title);
 const description=html.match(/name="description" content="([^"]+)"/)[1];assert.ok(!descriptions.has(description));descriptions.add(description);
 assert.ok(md.includes('Price your workload'));assert.ok(md.includes('Follow the request'));
 assert.equal((html.match(/id="calculator"/g)||[]).length,1);assert.ok(html.includes('data-snapshot='));
 assert.ok(!html.includes('aggregateRating'));assert.ok(html.includes('not a recorded model response'));
 }
});
