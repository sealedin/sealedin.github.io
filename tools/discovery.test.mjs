import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync, mkdtempSync, cpSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { sync } from './sync_catalog.mjs';
import { discoveryPages } from './discovery.mjs';
const root=new URL('../',import.meta.url);
const c=JSON.parse(readFileSync(new URL('tools/testdata/catalog.json',root)));
const shell=readFileSync(new URL('site/agents.html',root),'utf8');
const catalog=createRequire(import.meta.url)('../site/assets/catalog.js');
const decode=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&');
test('all models have canonical pages, allowed JSON-LD and valid bounded request examples',()=>{
 const pages=discoveryPages(c,shell);assert.equal(pages.size,(c.models.length+4)*2);
 for(const [name,text] of pages){
  if(!name.endsWith('.html'))continue;const slug=name.slice(0,-5);
  assert.equal((text.match(/<h1\b/g)||[]).length,1,name);
  assert.ok(text.includes(`rel="canonical" href="https://sealedin.ai/${slug}"`),name);
  assert.ok(text.includes(`href="/${slug}.md"`),name);
  for(const [,raw] of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)){
   JSON.parse(raw);assert.ok(text.includes(`'sha256-${createHash('sha256').update(raw).digest('base64')}'`));
  }
  if(slug==='mcp'||slug==='coding-agents')continue;
  const example=decode(text.match(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/)[1]);
  const request=JSON.parse(example.match(/-d '([\s\S]*)'/)[1]);
  assert.ok(c.models.some(m=>m.id===request.model),name);assert.equal(request.max_tokens,256);assert.equal(request.stream,false);
 }
});
test('landing pages select models by the catalog rather than marketing names',()=>{
 const pages=discoveryPages(c,shell);
 for(const m of c.models){
  const path=catalog.modelPath(m);
  assert.equal(pages.get('uncensored-ai-api.html').includes(`href="${path}"`),m.uncensored===true,m.id);
  assert.equal(pages.get('abliterated-ai-api.html').includes(`href="${path}"`),catalog.abliterated(m),m.id);
 }
 assert.ok(pages.get('abliterated-ai-api.md').includes('does not mean every fallback is the same abliterated model'));
});
test('added and removed models and changed prices reach pages, sitemap and both LLM files',()=>{
 const dir=mkdtempSync(join(tmpdir(),'sealedin-discovery-'));cpSync(new URL('site/',root),dir,{recursive:true});
 const update=structuredClone(c);const removed=update.models.pop();
 update.models.push({id:'new-provider/example/New-Model',name:'New Model',provider:'new-provider',upstream_id:'example/New-Model',input_usd_per_mtok:'0.123',output_usd_per_mtok:'0.456',max_input_tokens:32000,max_output_tokens:1000,uncensored:true});
 update.models[0].input_usd_per_mtok='7.123';sync(dir,update);const read=n=>readFileSync(join(dir,n),'utf8');
 assert.ok(!existsSync(join(dir,catalog.modelSlug(removed)+'.html')));
 assert.ok(read('sitemap.xml').includes('/model-new-provider-example-new-model'));
 assert.ok(!read('sitemap.xml').includes('/'+catalog.modelSlug(removed)+'<'));
 assert.ok(read('llms.txt').includes('/model-new-provider-example-new-model.md'));
 assert.ok(read('llms-full.txt').includes('# New Model API'));
 assert.ok(read(catalog.modelSlug(update.models[0])+'.html').includes('$7.123'));
 assert.deepEqual(sync(dir,update),[]);
});
test('removed models do not retain live pricing in the individual model region',()=>{
 const shown=catalog.regions['model-details'].md({...c,page_model_id:c.models[0].id,models:c.models.slice(1)});
 assert.ok(shown.includes('Not in the current catalog'));assert.ok(!shown.includes('$'));
});
test('colliding generated URLs fail before a write',()=>{
 const collision=structuredClone(c);collision.models.push({...c.models[0],id:c.models[0].id.replaceAll('/','-')});
 assert.throws(()=>discoveryPages(collision,shell),/collision/);
});
test('generated navigation and static assets resolve locally',()=>{
 const pages=discoveryPages(c,shell);
 for(const [name,text] of pages){
  if(!name.endsWith('.html'))continue;
  for(const [,href] of text.matchAll(/(?:href|src)="(\/[^"#]*)(?:#[^"]*)?"/g)){
   if(href==='/')continue;const path=href.slice(1);
   assert.ok(pages.has(path)||pages.has(path+'.html')||existsSync(new URL('site/'+path,root))||existsSync(new URL('site/'+path+'.html',root)),`${name}: ${href}`);
  }
 }
});
test('agent HTML and Markdown contain identical reference text',()=>{
 let html=readFileSync(new URL('site/agents.html',root),'utf8').match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
 html=decode(html.replace(/<!--[\s\S]*?-->/g,'').replace(/<[^>]+>/g,''));
 const md=readFileSync(new URL('site/agents.md',root),'utf8').replace(/<!--[\s\S]*?-->/g,'');assert.equal(html.trim(),md.trim());
});
