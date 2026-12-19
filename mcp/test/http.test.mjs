import test from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/client';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { createPublicHandler } from '../src/http.mjs';
const base='https://sealedin-mcp.vercel.app';
const api={catalog:async()=>({models:[]}),document:async()=> 'Public documentation'};
function handler(t,options={}){const h=createPublicHandler({api,...options});t.after(()=>h.close());return h;}
const request=(path='/mcp',options={})=>new Request(base+path,options);
test('remote HTTP discovery works with legacy MCP client, and exposes no balance or inference',async t=>{
  const h=handler(t);
  const client=new Client({name:'remote-test',version:'1'},{supportedProtocolVersions:['2025-11-25']});
  const transport=new StreamableHTTPClientTransport(new URL(base+'/mcp'),{fetch:(url,init)=>h.fetch(new Request(url,init))});
  t.after(()=>client.close());await client.connect(transport);
  const tools=await client.listTools();assert.equal(tools.tools.length,4);
  assert.ok(!tools.tools.some(t=>/chat|balance/.test(t.name)));
  const result=await client.callTool({name:'sealedin_list_models',arguments:{}});assert.equal(result.isError,undefined);
  const resources=await client.listResources();assert.equal(resources.resources.length,7);
});
test('public endpoint rejects credentials, arbitrary origins, hosts and query secrets',async t=>{
  const h=handler(t);
  for(const [req,status] of [
    [request('/mcp',{headers:{authorization:'Bearer test-key'}}),400],
    [request('/mcp?key=test-key'),400],
    [request('/mcp',{headers:{origin:'https://evil.example'}}),403],
    [new Request('https://evil.example/mcp'),403],
    [request(),405],
  ]) assert.equal((await h.fetch(req)).status,status);
});
test('health is crawl-excluded, approved origins get CORS, body and request rates are bounded',async t=>{
  const h=handler(t,{maxPerMinute:2});
  assert.equal((await h.fetch(request('/health'))).headers.get('x-robots-tag'),'noindex');
  const preflight=await h.fetch(request('/mcp',{method:'OPTIONS',headers:{origin:'https://chatgpt.com'}}));assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),'https://chatgpt.com');
  const headers={'content-type':'application/json',accept:'application/json, text/event-stream'};
  assert.equal((await h.fetch(request('/mcp',{method:'POST',headers,body:' '.repeat(33000)}))).status,413);
  await h.fetch(request('/mcp',{method:'POST',headers,body:'{}'}));
  assert.equal((await h.fetch(request('/mcp',{method:'POST',headers,body:'{}'}))).status,429);
});
