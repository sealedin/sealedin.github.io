import http from 'node:http';
import {once} from 'node:events';
import {readSSE} from '../site/assets/chat-preview-stream.js';
import previewModels from '../site/assets/preview-models.json' with {type:'json'};
import {DatabaseSync} from 'node:sqlite';
import {createHmac, randomBytes} from 'node:crypto';
import {isIP} from 'node:net';
import {pathToFileURL} from 'node:url';

const productContext = `For questions about SealedIn or OnionGPT, first consult this product context, based on the project's local documentation. Do not claim you browsed or checked live information. SealedIn is an OpenAI- and Anthropic-compatible API for open-weight models, with a focus on uncensored models and privacy through attested gateway and GPU hardware. It offers cryptocurrency-funded API keys. OnionGPT is a chat client for HTTPS and Tor using SealedIn API keys. Its documented full-web architecture establishes TLS from the browser to SealedIn through a transport tunnel; the website server forwards ciphertext. Account-v2 encrypts history and imported keys in the browser. Device security and the delivered application code remain trust boundaries. This homepage preview is different: its server proxy receives plaintext and uses a shared server-side key; the marketing page includes analytics. Never describe this preview as providing the full client's encrypted transport or guaranteed anonymity. Distinguish product documentation from independently verified properties. Do not invent current prices, model availability, deployment status, or guarantees; direct users to https://sealedin.ai/trust and https://chat.sealedin.ai for details requiring current verification. Use this context only when relevant to the user's question, without unsolicited promotion.`;

export function networkKey(ip) {
  if (ip?.startsWith('::ffff:')) ip=ip.slice(7);
  if (isIP(ip)===4) return ip;
  if (isIP(ip)===6) {
    const [a,b='']=ip.split('::'), left=a?a.split(':'):[], right=b?b.split(':'):[];
    return [...left,...Array(8-left.length-right.length).fill('0'),...right].slice(0,4).map(x=>parseInt(x,16).toString(16)).join(':')+'::/64';
  }
  throw Error('Invalid network address');
}
export function createPreview({dbPath,secret,origin,apiOrigin=origin,apiKey,model=previewModels[0].id,dailyCap=300,trustProxy=false,complete,streamComplete,fetchUpstream=fetch,secure=true,clock=Date.now}) {
  if (!secret || secret.length<32 || !origin || !Number.isInteger(dailyCap) || dailyCap<1) throw Error('Preview configuration missing');
  if(!previewModels.some(m=>m.id===model))throw Error('Preview model must belong to the allowlist');
  const db=new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS quota (id TEXT PRIMARY KEY, used INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, used INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, at INTEGER NOT NULL);');
  const mac=(scope,value)=>createHmac('sha256',secret).update(scope+'\0'+value).digest('hex');
  const used=id=>db.prepare('SELECT used FROM quota WHERE id=?').get(id)?.used||0;
  let active=0;
  const infer=streamComplete || (complete ? async function* (messages,selectedModel,options){yield await complete(messages,selectedModel,options);} : async function* (messages,selectedModel,{signal,onFinish}){
    if(!apiKey||!model)throw Error('Unavailable');
    const systemMessages = [];
    if (/sealed\s*in|onion\s*gpt|онион|силедин/i.test(messages.filter(m=>m.role==='user').map(m=>m.content).join(' '))) {
      systemMessages.push({role:'system',content:productContext});
    }
    const response = await fetchUpstream('https://api.sealedin.ai/v1/chat/completions', {
      method:'POST', redirect:'error',
      headers:{Authorization:`Bearer ${apiKey}`,'Content-Type':'application/json'},
      body:JSON.stringify({model:selectedModel,messages:[...systemMessages,...messages],max_tokens:4000,stream:true}),
      signal
    });
    if(!response.ok){await response.body?.cancel();throw Error('Unavailable');}
    if(!response.headers.get('content-type')?.includes('text/event-stream')){await response.body?.cancel();throw Error('Invalid stream');}
    let done=false;
    for await(const data of readSSE(response.body,{maxBytes:2097152})){
      if(data==='[DONE]'){done=true;break;}
      const value=JSON.parse(data);if(value.error)throw Error('Upstream error');
      const choice=value.choices?.[0];
      if(choice?.finish_reason)onFinish?.(['stop','length','content_filter','tool_calls'].includes(choice.finish_reason)?choice.finish_reason:'other');
      const delta=choice?.delta?.content;
      if(delta!==undefined&&delta!==null){if(typeof delta!=='string')throw Error('Invalid delta');yield delta;}
    }
    if(!done)throw Error('Incomplete stream');
  });
  const server=http.createServer(async(req,res)=>{
    const json=(status,value)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
    try {
      if(!['/api/preview/status','/api/preview/message'].includes(req.url))return json(404,{error:'NOT_FOUND'});
      if(req.headers.host!==new URL(apiOrigin).host)return json(421,{error:'HOST'});
      if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&req.headers.origin!==origin))return json(403,{error:'ORIGIN'});
      if(req.headers.origin===origin){
        res.setHeader('Access-Control-Allow-Origin',origin);
        res.setHeader('Access-Control-Allow-Credentials','true');res.setHeader('Vary','Origin');
      }
      if(req.method==='OPTIONS'){
        if(req.headers.origin!==origin)return json(403,{error:'ORIGIN'});
        res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type, X-Preview-CSRF','Access-Control-Max-Age':'600'});return res.end();
      }
      const rawIP=trustProxy?req.headers['x-preview-client-ip']:req.socket.remoteAddress;
      const network=mac('network',networkKey(rawIP));
      const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('sealedin_preview='))?.slice(17);
      const [id,signature]=raw?.split('.')||[];
      const valid=/^[a-f0-9]{48}$/.test(id||'')&&signature===mac('cookie',id);
      const visitor=valid?id:randomBytes(24).toString('hex'), identity=mac('visitor',visitor);
      if(!valid)res.setHeader('Set-Cookie',`sealedin_preview=${visitor}.${mac('cookie',visitor)}; Path=/api/preview; HttpOnly; SameSite=Strict; Max-Age=31536000${secure?'; Secure':''}`);
      const remaining=()=>Math.max(0,3-Math.max(used(identity),used(network)));
      if(req.method==='GET'&&req.url.endsWith('/status'))return json(200,{remaining:remaining(),csrf:mac('csrf',visitor),models:previewModels,defaultModel:model,available:!!(complete||streamComplete||apiKey)});
      if(req.method!=='POST'||!req.url.endsWith('/message'))return json(405,{error:'METHOD'});
      if(!valid||req.headers.origin!==origin||req.headers['x-preview-csrf']!==mac('csrf',visitor))return json(403,{error:'SESSION'});
      if(!req.headers['content-type']?.startsWith('application/json'))return json(415,{error:'CONTENT_TYPE'});
      if(Number(req.headers['content-length']||0)>600000)return json(413,{error:'TOO_LARGE'});
      const chunks=[];let bytes=0;
      for await(const chunk of req){bytes+=chunk.length;if(bytes>600000)return json(413,{error:'TOO_LARGE'});chunks.push(chunk);}
      const body=Buffer.concat(chunks).toString('utf8');
      let messages,selectedModel;try {({messages,model:selectedModel=model}=JSON.parse(body));}catch{return json(400,{error:'MESSAGES'});}
      if(!previewModels.some(m=>m.id===selectedModel))return json(400,{error:'MODEL',remaining:remaining()});
      if(!Array.isArray(messages)||messages.length<1||messages.length>5||messages.length%2!==1||messages.some((m,i)=>!m||m.role!==(i%2?'assistant':'user')||typeof m.content!=='string'||!m.content.trim()||m.content.length>(m.role==='assistant'?64000:3000)))return json(400,{error:'MESSAGES'});
      if(!remaining())return json(429,{error:'LIMIT',remaining:0,chat:'https://chat.sealedin.ai/',buy:'https://sealedin.ai/#buy'});
      if(!complete&&!streamComplete&&(!apiKey||!model))return json(503,{error:'UNAVAILABLE',remaining:remaining()});
      if(active>=8)return json(503,{error:'BUSY',remaining:remaining()});
      // One synchronous transaction reserves quota before any asynchronous inference.
      // Failed requests remain charged: retries cannot become free upstream calls.
      const now=clock(),day=new Date(now).toISOString().slice(0,10);
      db.exec('BEGIN IMMEDIATE');
      try {
        if(!remaining()){db.exec('ROLLBACK');return json(429,{error:'LIMIT',remaining:0});}
        if(now-(db.prepare('SELECT at FROM attempts WHERE id=?').get(network)?.at||0)<5000){db.exec('ROLLBACK');return json(429,{error:'RATE',remaining:remaining()});}
        if((db.prepare('SELECT used FROM daily WHERE day=?').get(day)?.used||0)>=dailyCap){db.exec('ROLLBACK');return json(503,{error:'BUDGET',remaining:remaining()});}
        const nextUsed=Math.max(used(identity),used(network))+1;
        for(const key of [identity,network])db.prepare('INSERT INTO quota VALUES (?,?) ON CONFLICT(id) DO UPDATE SET used=excluded.used').run(key,nextUsed);
        db.prepare('INSERT INTO daily VALUES (?,1) ON CONFLICT(day) DO UPDATE SET used=used+1').run(day);
        db.prepare('INSERT INTO attempts VALUES (?,?) ON CONFLICT(id) DO UPDATE SET at=excluded.at').run(network,now);
        db.exec('COMMIT');
      }catch(err){db.exec('ROLLBACK');throw err;}
      active++;
      const controller=new AbortController();
      const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(180000)]);
      const disconnect=()=>{if(!res.writableEnded)controller.abort();};
      res.on('close',disconnect);
      const streaming=req.headers.accept?.includes('text/event-stream');
      const event=async value=>{
        signal.throwIfAborted();if(res.destroyed)throw Error('Disconnected');
        if(!res.write('data: '+JSON.stringify(value)+'\n\n'))await once(res,'drain',{signal});
      };
      try {
        if(res.destroyed)throw Error('Disconnected');
        if(streaming){
          res.writeHead(200,{'Content-Type':'text/event-stream; charset=utf-8','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff'});
          res.flushHeaders();await event({type:'meta',remaining:remaining()});
        }
        let finishReason=null;
        const source=infer(messages.map(({role,content})=>({role,content})),selectedModel,{signal,onFinish:reason=>{finishReason=reason;}});
        let answer='',pending='';
        for await(const chunk of source){
          signal.throwIfAborted();
          if(typeof chunk!=='string')throw Error('Invalid response');
          if(answer.length+chunk.length>64000)throw Error('Response too large');
          answer+=chunk;pending+=chunk;
          if(apiKey&&pending.includes(apiKey))throw Error('Sensitive upstream response');
          // Hold a short tail so a credential split over multiple deltas never escapes.
          const count=Math.max(0,pending.length-(apiKey?.length||1)+1);
          if(count){const delta=pending.slice(0,count);pending=pending.slice(count);if(streaming)await event({type:'delta',text:delta});}
        }
        if(!answer.trim())throw Error('Empty response');
        if(streaming){
          if(pending)await event({type:'delta',text:pending});
          await event({type:'done',remaining:remaining(),finishReason,maxOutputTokens:4000});res.end();return;
        }
        return json(200,{answer,remaining:remaining(),finishReason,maxOutputTokens:4000});
      }catch(error){
        if(res.destroyed||controller.signal.aborted)return;
        const code=signal.reason?.name==='TimeoutError'?'TIMEOUT':['Response too large','Stream too large','Event too large'].includes(error.message)?'RESPONSE_SIZE':'UPSTREAM';
        if(streaming&&res.headersSent){res.end('data: '+JSON.stringify({type:'error',error:code,remaining:remaining()})+'\n\n');return;}
        return json(502,{error:code,remaining:remaining()});
      }finally{controller.abort();res.off('close',disconnect);active--;}

    }catch{return json(400,{error:'REQUEST'});}
  });
  server.maxConnections=128;server.maxRequestsPerSocket=100;
  server.requestTimeout=15000;server.headersTimeout=10000;
  return {server,db};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  process.umask(0o077);
  const app=createPreview({dbPath:process.env.PREVIEW_DB||'preview.sqlite',secret:process.env.PREVIEW_SECRET,origin:process.env.PREVIEW_ORIGIN||'https://sealedin.ai',apiOrigin:process.env.PREVIEW_API_ORIGIN||process.env.PREVIEW_ORIGIN||'https://sealedin.ai',apiKey:process.env.PREVIEW_API_KEY,model:process.env.PREVIEW_MODEL,dailyCap:Number(process.env.PREVIEW_DAILY_CAP||300),trustProxy:process.env.PREVIEW_TRUST_PROXY==='true'});
  app.server.listen(Number(process.env.PORT||3090),process.env.PREVIEW_HOST||'127.0.0.1');
}
