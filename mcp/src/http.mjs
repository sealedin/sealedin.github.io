import { createMcpHandler } from '@modelcontextprotocol/server';
import { createServer } from './server.mjs';
import { SealedInAPI } from './api.mjs';

// Only public data is cached. Never instantiate this adapter with a key.
class PublicAPI extends SealedInAPI {
  constructor(){super({key:''});this.cache=new Map();}
  async cached(key,load){
    const previous=this.cache.get(key);
    if(previous && previous.expires>Date.now()) return previous.value;
    const entry={expires:Date.now()+60_000,value:Promise.resolve().then(load)};
    this.cache.set(key,entry);
    try{return await entry.value;}catch(error){if(this.cache.get(key)===entry)this.cache.delete(key);throw error;}
  }
  catalog(signal){return this.cached('catalog',()=>super.catalog(signal));}
  document(topic,signal){return this.cached(`doc:${topic}`,()=>super.document(topic,signal));}
}
const origins = new Set(['https://sealedin.ai','https://www.sealedin.ai','https://chatgpt.com','https://claude.ai']);
const silent = {debug(){},info(){},warn(){},error(){},log(){}};
export function createPublicHandler({api=new PublicAPI(),allowedHostnames=['sealedin-mcp.vercel.app'],clock=Date.now,maxPerMinute=120}={}) {
  const handler=createMcpHandler(()=>createServer({config:{key:'',inference:false,maxCalls:1,maxOutput:1024},api}),{
    legacy:'stateless',responseMode:'json',maxRequestBodySize:32768,maxSubscriptions:0,logger:silent,onerror:()=>{},
  });
  let windowStart=0;let count=0;
  const respond=(body,status=200,extra={})=>new Response(body,{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex',...extra}});
  return {
    close:()=>handler.close(),
    async fetch(request){
      const url=new URL(request.url);
      if(!allowedHostnames.includes(url.hostname)) return respond('{"error":"Invalid host"}',403);
      const origin=request.headers.get('origin');
      if(origin && !origins.has(origin) && origin!==url.origin) return respond('{"error":"Origin not allowed"}',403);
      const cors=origin ? {'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type, MCP-Protocol-Version, MCP-Session-Id','Access-Control-Expose-Headers':'MCP-Protocol-Version'} : {};
      if(request.method==='OPTIONS') return respond(null,204,cors);
      if(request.headers.has('authorization') || url.search) return respond('{"error":"Public discovery only. Do not send API keys or query parameters. Use the local npm package for private inference."}',400,cors);
      if(url.pathname==='/health') return respond(JSON.stringify({status:'ok',service:'sealedin-mcp',mode:'public-discovery',documentation:'https://sealedin.ai/mcp'}),200,cors);
      if(url.pathname==='/') return new Response(null,{status:302,headers:{Location:'https://sealedin.ai/mcp','X-Robots-Tag':'noindex'}});
      if(!['/mcp','/api/mcp'].includes(url.pathname)) return respond('{"error":"Not found"}',404,cors);
      if(request.method!=='POST') return respond('{"error":"Use MCP Streamable HTTP POST at /mcp"}',405,{...cors,Allow:'POST, OPTIONS'});
      if(clock()-windowStart>=60_000){windowStart=clock();count=0;}
      if(++count>maxPerMinute) return respond('{"error":"Too many requests"}',429,{...cors,'Retry-After':'60'});
      try{
        const response=await handler.fetch(request);
        const headers=new Headers(response.headers);
        for(const [key,value] of Object.entries(cors))headers.set(key,value);
        headers.set('Cache-Control','no-store');headers.set('X-Content-Type-Options','nosniff');headers.set('X-Robots-Tag','noindex');
        return new Response(response.body,{status:response.status,headers});
      }catch{return respond('{"error":"MCP request failed"}',500,cors);}
    },
  };
}
