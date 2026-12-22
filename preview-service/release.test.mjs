import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPreview} from './server.mjs';

test('exact production-origin CORS, preflight and full continuation context with one charged attempt',async()=>{
 const origin='https://sealedin.ai',apiOrigin='http://127.0.0.1:32240';let captured,calls=0;
 const app=createPreview({dbPath:':memory:',secret:'s'.repeat(64),origin,apiOrigin,secure:false,complete:async messages=>{captured=messages;calls++;return 'Continued from the end.';}});
 await new Promise(r=>app.server.listen(32240,'127.0.0.1',r));
 try{
  const preflight=await fetch(apiOrigin+'/api/preview/message',{method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type,x-preview-csrf'}});
  assert.equal(preflight.status,204);assert.equal(preflight.headers.get('access-control-allow-origin'),origin);assert.equal(preflight.headers.get('access-control-allow-credentials'),'true');
  const bad=await fetch(apiOrigin+'/api/preview/message',{method:'OPTIONS',headers:{Origin:'https://evil.example'}});assert.equal(bad.status,403);assert.equal(bad.headers.get('access-control-allow-origin'),null);
  const r=await fetch(apiOrigin+'/api/preview/status',{headers:{Origin:origin}}),s=await r.json();
  assert.equal(r.headers.get('access-control-allow-origin'),origin);assert.equal(s.remaining,3);
  const opts={method:'POST',headers:{Origin:origin,Cookie:r.headers.get('set-cookie').split(';')[0],'Content-Type':'application/json','X-Preview-CSRF':s.csrf}};
  const previous='Long previous answer. '.repeat(2000)+'UNIQUE-END-OF-ANSWER';
  const messages=[{role:'user',content:'Write a long answer.'},{role:'assistant',content:previous},{role:'user',content:'Continue from where you stopped, without repeating.'}];
  const continuation=await fetch(apiOrigin+'/api/preview/message',{...opts,body:JSON.stringify({messages})});assert.equal(continuation.status,200);assert.equal((await continuation.json()).remaining,2);assert.equal(calls,1);assert.equal(captured[1].content,previous);
  const repeat=await fetch(apiOrigin+'/api/preview/message',{...opts,body:JSON.stringify({messages})});assert.equal((await repeat.json()).error,'RATE');assert.equal(calls,1);
  const tooLong=await fetch(apiOrigin+'/api/preview/message',{...opts,body:JSON.stringify({messages:[{role:'user',content:'a'.repeat(3001)}]})});assert.equal((await tooLong.json()).error,'MESSAGES');
  const forged=await fetch(apiOrigin+'/api/preview/message',{...opts,headers:{...opts.headers,Origin:'https://evil.example'},body:JSON.stringify({messages})});assert.equal(forged.status,403);assert.equal(forged.headers.get('access-control-allow-origin'),null);
 }finally{app.server.closeAllConnections();await new Promise(r=>app.server.close(r));app.db.close();}
});
