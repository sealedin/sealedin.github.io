import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport } from '@modelcontextprotocol/server';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { createServer, readConfig } from '../src/server.mjs';
import { SealedInAPI, API, DOCS } from '../src/api.mjs';
const catalog=JSON.parse(readFileSync(new URL('../../tools/testdata/catalog.json',import.meta.url)));
const model=catalog.models[0].id;
const config={key:'test-only-key',inference:true,maxCalls:1,maxOutput:1024};
const reply={model:'actual-upstream',choices:[{index:0,finish_reason:'stop',message:{role:'assistant',content:'hello'}}],usage:{prompt_tokens:2,completion_tokens:1,total_tokens:3}};
function fixture(overrides={}){
  const requests=[];
  const api=new SealedInAPI({key:config.key,fetchImpl:async(url,options)=>{
    requests.push({url,options});
    if(overrides.fetch) return overrides.fetch(url,options);
    if(url.endsWith('/v1/catalog')) return Response.json(catalog);
    if(url.endsWith('/v1/models')) return Response.json({data:[{id:model}]});
    if(url.endsWith('/key/info')) return Response.json({key:'must-not-return',info:{spend:2,max_budget:10,key_alias:'private-alias',metadata:{private:true}}});
    if(url.endsWith('/chat/completions')) return overrides.chat ? overrides.chat() : Response.json(reply);
    return new Response('# Setup\n\nUse the API for private inference.\n\nPrivacy and attestation details.');
  }});
  return {api,requests};
}
async function session(t,configOverride={},api){
  const server=createServer({config:{...config,...configOverride},api:api || fixture().api});
  const client=new Client({name:'sealedin-test',version:'1.0.0'});
  const [a,b]=InMemoryTransport.createLinkedPair();
  await server.connect(b); await client.connect(a);
  t.after(async()=>{await client.close();await server.close();});
  return client;
}
const call=(client,name,args={})=>client.callTool({name,arguments:args});
const data=response=>response.structuredContent || JSON.parse(response.content[0].text);
const chatArgs={model,messages:[{role:'user',content:'hello'}],max_tokens:32};

test('public mode exposes four discovery tools and resources with no paid or account tools',async t=>{
  const {api,requests}=fixture();const client=await session(t,{key:'',inference:false},api);
  const tools=await client.listTools();assert.equal(tools.tools.length,4);
  assert.ok(tools.tools.every(tool=>tool.annotations.readOnlyHint));
  const models=data(await call(client,'sealedin_list_models',{uncensored:true,has_abliterated_route:true}));
  assert.equal(models.total,2);assert.ok(models.models.every(m=>m.route_note.includes('different variants')));
  assert.equal(requests[0].options.headers.Authorization,undefined);
  const resources=await client.listResources();assert.equal(resources.resources.length,7);
  const resource=await client.readResource({uri:DOCS.privacy});assert.match(resource.contents[0].text,/Privacy/);
});
test('live model lookup and pagination use exact public IDs',async t=>{
  const client=await session(t);
  const first=data(await call(client,'sealedin_list_models',{limit:1}));assert.equal(first.next_offset,1);
  const modelResult=data(await call(client,'sealedin_get_model',{model}));assert.equal(modelResult.id,model);
  assert.equal((await call(client,'sealedin_get_model',{model:'invented'})).isError,true);
});
test('search and read docs return source URLs, excerpt pagination, no user-controlled URLs',async t=>{
  const client=await session(t);
  const found=data(await call(client,'sealedin_search_docs',{query:'privacy attestation'}));assert.ok(found.matches.length);
  assert.ok(found.matches.every(m=>Object.values(DOCS).includes(m.url)));
  const page=data(await call(client,'sealedin_read_docs',{topic:'privacy',length:10}));assert.equal(page.text.length,10);assert.equal(page.next_offset,10);
  assert.equal((await call(client,'sealedin_read_docs',{topic:'https://evil.invalid'})).isError,true);
});
test('key info only returns spend, budget and remaining balance',async t=>{
  const client=await session(t);const balance=data(await call(client,'sealedin_get_balance'));
  assert.deepEqual(balance,{spend_usd:2,max_budget_usd:10,remaining_usd:8});
});
test('paid request verifies access, forwards exact limits, returns upstream and consumes one slot',async t=>{
  const {api,requests}=fixture();const client=await session(t,{},api);
  const output=data(await call(client,'sealedin_chat',chatArgs));assert.equal(output.model,'actual-upstream');assert.equal(output.calls_remaining,0);
  const paid=requests.find(r=>r.options.method==='POST');assert.equal(paid.url,`${API}/v1/chat/completions`);
  assert.deepEqual(JSON.parse(paid.options.body),{...chatArgs,stream:false});assert.equal(paid.options.redirect,'error');
  assert.equal(paid.options.headers.Authorization,`Bearer ${config.key}`);
  assert.equal((await call(client,'sealedin_chat',chatArgs)).isError,true);
  assert.equal(requests.filter(r=>r.options.method==='POST').length,1);
});
test('upstream errors never echo private bodies and do not retry or refund the slot',async t=>{
  const {api,requests}=fixture({chat:()=>new Response('test-only-key private prompt',{status:503})});
  const client=await session(t,{},api);const failure=await call(client,'sealedin_chat',chatArgs);
  assert.equal(failure.isError,true);assert.match(failure.content[0].text,/503/);assert.doesNotMatch(JSON.stringify(failure),/test-only-key|private prompt/);
  await call(client,'sealedin_chat',chatArgs);assert.equal(requests.filter(r=>r.options.method==='POST').length,1);
});
test('network failure is sanitized and uncertain inference is never replayed',async t=>{
  const {api,requests}=fixture({chat:()=>{throw new Error('test-only-key private prompt');}});
  const client=await session(t,{},api);const failure=await call(client,'sealedin_chat',chatArgs);
  assert.equal(failure.isError,true);assert.doesNotMatch(JSON.stringify(failure),/test-only-key|private prompt/);
  await call(client,'sealedin_chat',chatArgs);assert.equal(requests.filter(r=>r.options.method==='POST').length,1);
});
test('unknown models and excess output fail before sending billable requests',async t=>{
  const {api,requests}=fixture();const client=await session(t,{},api);
  assert.equal((await call(client,'sealedin_chat',{...chatArgs,model:'fake'})).isError,true);
  assert.equal((await call(client,'sealedin_chat',{...chatArgs,max_tokens:1025})).isError,true);
  assert.equal(requests.filter(r=>r.options.method==='POST').length,0);
});
test('parallel paid calls cannot exceed the configured call limit',async t=>{
  let release;let started;const ready=new Promise(r=>started=r);
  const {api,requests}=fixture({chat:()=>{started();return new Promise(r=>release=()=>r(Response.json(reply)));}});
  const client=await session(t,{},api);const first=call(client,'sealedin_chat',chatArgs);await ready;
  const second=await call(client,'sealedin_chat',chatArgs);assert.equal(second.isError,true);
  release();assert.equal(data(await first).calls_remaining,0);
  assert.equal(requests.filter(r=>r.options.method==='POST').length,1);
});
test('malformed catalog fails closed and body size is bounded',async()=>{
  const malformed=fixture({fetch:()=>Response.json({models:[{id:'fake'}]})});await assert.rejects(malformed.api.catalog(),/unsupported format/);
  const huge=fixture({fetch:()=>new Response('a'.repeat(2*1024*1024+1))});await assert.rejects(huge.api.document('api'),/2 MiB/);
});
test('configuration rejects invalid limits and requires a key for inference',()=>{
  assert.equal(readConfig({}).inference,false);assert.equal(readConfig({}).maxCalls,1);
  for(const env of [{SEALEDIN_MAX_CALLS:'0'},{SEALEDIN_MAX_CALLS:'NaN'},{SEALEDIN_MAX_OUTPUT_TOKENS:'1e9'},{SEALEDIN_ENABLE_INFERENCE:'yes'}]) assert.throws(()=>readConfig(env));
  assert.throws(()=>createServer({config:{...config,key:''}}),/requires/);
});
test('real stdio client discovers the CLI tools and closes cleanly without a key',async()=>{
  const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../src/cli.mjs',import.meta.url))],env:{PATH:process.env.PATH,SEALEDIN_KEY:'',SEALEDIN_ENABLE_INFERENCE:'0'},stderr:'pipe'});
  const client=new Client({name:'sealedin-stdio-test',version:'1.0.0'},{supportedProtocolVersions:['2025-11-25']});
  try {await client.connect(transport);assert.equal((await client.listTools()).tools.length,4);} finally {await client.close();}
});

test('credentials are never sent to public origins and redirects are disabled',async()=>{
  const {api,requests}=fixture();await api.catalog();await api.document('privacy');await api.keyInfo();
  for(const request of requests){
    assert.equal(request.options.redirect,'error');
    assert.equal(request.options.headers.Authorization,request.url.endsWith('/key/info') ? `Bearer ${config.key}` : undefined);
  }
});
test('inaccessible model stops before inference',async t=>{
  const {api,requests}=fixture();api.accessibleModels=async()=>[];
  const client=await session(t,{},api);
  assert.equal((await call(client,'sealedin_chat',chatArgs)).isError,true);
  assert.equal(requests.filter(r=>r.options.method==='POST').length,0);
});
test('client cancellation reaches the upstream request without replay',async t=>{
  let started;const ready=new Promise(r=>started=r);let cancelled;const aborted=new Promise(r=>cancelled=r);
  const {api,requests}=fixture();
  const original=api.fetch;
  api.fetch=async(url,options)=>{
    if(!url.endsWith('/chat/completions')) return original(url,options);
    started();
    return new Promise((resolve,reject)=>{
      options.signal.addEventListener('abort',()=>{cancelled();reject(new Error('cancelled private diagnostic'));},{once:true});
    });
  };
  const client=await session(t,{},api);const controller=new AbortController();
  const pending=client.callTool({name:'sealedin_chat',arguments:chatArgs},{signal:controller.signal});
  const rejected=assert.rejects(pending);
  await ready;controller.abort();await rejected;
  await Promise.race([aborted,new Promise((_,reject)=>{const timer=setTimeout(()=>reject(new Error('Cancellation not propagated')),1000);timer.unref();})]);
  assert.equal((await call(client,'sealedin_chat',chatArgs)).isError,true);
});

test('uncapped key response is reported as unknown remaining budget, never zero or infinite credit',async()=>{
  const {api}=fixture({fetch:()=>Response.json({key:'must-not-return',info:{spend:0,max_budget:null}})});
  assert.deepEqual(await api.keyInfo(),{spend_usd:0,max_budget_usd:null,remaining_usd:null});
});
