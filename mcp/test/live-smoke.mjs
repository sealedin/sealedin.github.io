import { Client } from '@modelcontextprotocol/client';
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const client=new Client({name:'sealedin-public-smoke',version:'1.0.0'});
const transport=new StdioClientTransport({command:process.execPath,args:[fileURLToPath(new URL('../src/cli.mjs',import.meta.url))],env:{PATH:process.env.PATH,SEALEDIN_KEY:'',SEALEDIN_ENABLE_INFERENCE:'0'},stderr:'pipe'});
try {
  await client.connect(transport);
  assert.equal((await client.listTools()).tools.length,4);
  const models=await client.callTool({name:'sealedin_list_models',arguments:{limit:2}});
  assert.ok(!models.isError,models.content?.[0]?.text);
  assert.ok(models.structuredContent.total>0);
  const docs=await client.callTool({name:'sealedin_read_docs',arguments:{topic:'trust',length:500}});
  assert.ok(!docs.isError,docs.content?.[0]?.text);
  assert.ok(docs.structuredContent.text.length>0);
  console.log(JSON.stringify({protocol:'stdio',models:models.structuredContent.total,docs:'ok',inference:'not called'}));
} finally { await client.close(); }
