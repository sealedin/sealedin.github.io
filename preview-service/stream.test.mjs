import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {createPreview} from './server.mjs';
import {readSSE} from '../site/assets/chat-preview-stream.js';
const bytes=new TextEncoder();
const source=text=>new ReadableStream({start(c){for(const b of bytes.encode(text))c.enqueue(Uint8Array.of(b));c.close();}});
let nextPort=32200;
async function start(options={}){
 const port=nextPort++,origin=`http://127.0.0.1:${port}`;
 const app=createPreview({dbPath:':memory:',secret:'s'.repeat(64),origin,secure:false,...options});
 await new Promise(r=>app.server.listen(port,'127.0.0.1',r));
 const r=await fetch(origin+'/api/preview/status'),session=await r.json();
 const headers={origin,cookie:r.headers.get('set-cookie').split(';')[0],'content-type':'application/json','x-preview-csrf':session.csrf,accept:'text/event-stream'};
 return {app,origin,send:(signal)=>fetch(origin+'/api/preview/message',{method:'POST',headers,signal,body:JSON.stringify({messages:[{role:'user',content:'Hello'}]})}),close:async()=>{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));app.db.close();}};
}
test('SSE handles split UTF-8, CRLF, multiple data lines and rejects incomplete or excessive events',async()=>{
 const values=[];for await(const item of readSSE(source(': heartbeat\r\ndata: Привет 🧅\r\ndata: next\r\n\r\ndata: [DONE]\n\n')))values.push(item);
 assert.deepEqual(values,['Привет 🧅\nnext','[DONE]']);
 for(const [text,opts] of [['data: partial',{}],['data: abcdef\n\n',{maxBytes:3}],['data: abcdef\n\n',{maxEvent:3}]])await assert.rejects(async()=>{for await(const item of readSSE(source(text),opts))void item;});
});
test('first delta arrives before completion; stopping aborts inference and keeps quota spent',async()=>{
 let aborted=false;
 const fixture=await start({streamComplete:async function*(messages,model,{signal}){try{yield 'First visible words';await delay(10000,null,{signal});yield 'never reached';}finally{aborted=signal.aborted;}}});
 try{
  const controller=new AbortController(),response=await fixture.send(controller.signal);
  assert.match(response.headers.get('content-type'),/text\/event-stream/);
  const iterator=readSSE(response.body)[Symbol.asyncIterator]();
  assert.deepEqual(JSON.parse((await iterator.next()).value),{type:'meta',remaining:2});
  assert.equal(JSON.parse((await iterator.next()).value).text,'First visible words');
  controller.abort();await iterator.return().catch(()=>{});
  for(let i=0;i<50&&!aborted;i++)await delay(10);
  assert.equal(aborted,true);
  assert.equal((await (await fetch(fixture.origin+'/api/preview/status')).json()).remaining,2);
 }finally{await fixture.close();}
});
test('provider stream=true, fixed endpoint and parsed deltas; no reasoning or upstream metadata forwarded',async()=>{
 let args;
 const fixture=await start({apiKey:'synthetic-secret',fetchUpstream:async(url,options)=>{args={url,options};return new Response(source('data: '+JSON.stringify({choices:[{delta:{reasoning_content:'private reasoning'}}]})+'\n\ndata: '+JSON.stringify({choices:[{delta:{content:'Hello 🧅'}}]})+'\n\ndata: [DONE]\n\n'),{headers:{'content-type':'text/event-stream'}});}});
 try{
  const r=await fixture.send();const events=[];for await(const item of readSSE(r.body))events.push(JSON.parse(item));
  assert.equal(args.url,'https://api.sealedin.ai/v1/chat/completions');assert.equal(JSON.parse(args.options.body).stream,true);assert.equal(JSON.parse(args.options.body).max_tokens,4000);
  assert.equal(events.filter(x=>x.type==='delta').map(x=>x.text).join(''),'Hello 🧅');assert.equal(events.at(-1).type,'done');assert.ok(!JSON.stringify(events).includes('reasoning'));
 }finally{await fixture.close();}
});
test('split credential is blocked; errors are generic and terminal; missing DONE fails closed',async()=>{
 for(const kind of ['secret','truncated','error','oversized']){
  const key='sk-synthetic-secret';
  const fixture=await start({apiKey:key,fetchUpstream:async()=>{
   let text='';const delta=value=>'data: '+JSON.stringify({choices:[{delta:{content:value}}]})+'\n\n';
   if(kind==='secret')text=delta('sk-synthetic-')+delta('secret')+'data: [DONE]\n\n';
   if(kind==='truncated')text=delta('Partial content without terminal marker');
   if(kind==='error')text='data: '+JSON.stringify({error:{message:'private provider details'}})+'\n\n';
   if(kind==='oversized')text=delta('a'.repeat(64001))+'data: [DONE]\n\n';
   return new Response(source(text),{headers:{'content-type':'text/event-stream'}});
  }});
  try{const response=await fixture.send(),text=await response.text();assert.ok(!text.includes(key));assert.ok(!text.includes('private provider details'));assert.match(text,/"type":"error"/);assert.doesNotMatch(text,/"type":"done"/);assert.equal((await (await fetch(fixture.origin+'/api/preview/status')).json()).remaining,2);}finally{await fixture.close();}
 }
});
test('three streamed attempts exhaust the allowance; fourth is rejected before inference',async()=>{
 let now=1800000000000,calls=0;
 const fixture=await start({clock:()=>now,streamComplete:async function*(){calls++;yield 'Hello';}});
 try{
  for(let i=0;i<3;i++){const response=await fixture.send();const data=await response.text();assert.match(data,/"type":"done"/);now+=6000;}
  const blocked=await fixture.send();assert.equal(blocked.status,429);assert.equal((await blocked.json()).error,'LIMIT');assert.equal(calls,3);
 }finally{await fixture.close();}
});

test('provider finish reasons distinguish truncated and normal completion without exposing arbitrary metadata',async()=>{
 for(const [providerReason,expected] of [['length','length'],['stop','stop'],['private-provider-details','other']]){
  const fixture=await start({apiKey:'synthetic-secret',fetchUpstream:async()=>new Response(source(
   'data: '+JSON.stringify({choices:[{delta:{content:'Visible answer'}}]})+'\n\n'+
   'data: '+JSON.stringify({choices:[{delta:{},finish_reason:providerReason}]})+'\n\n'+
   'data: [DONE]\n\n'),{headers:{'content-type':'text/event-stream'}})});
  try{
   const response=await fixture.send(),events=[];for await(const data of readSSE(response.body))events.push(JSON.parse(data));
   const done=events.at(-1);assert.equal(done.type,'done');assert.equal(done.finishReason,expected);assert.equal(done.maxOutputTokens,4000);
   assert.equal(events.filter(x=>x.type==='delta').map(x=>x.text).join(''),'Visible answer');assert.ok(!JSON.stringify(events).includes('private-provider-details'));
  }finally{await fixture.close();}
 }
});
