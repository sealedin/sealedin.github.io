import {Client,StreamableHTTPClientTransport} from '@modelcontextprotocol/client';
import assert from 'node:assert/strict';
const endpoint=process.argv[2] || 'https://sealedin-mcp.vercel.app/mcp';
const client=new Client({name:'sealedin-remote-smoke',version:'1'},{supportedProtocolVersions:['2025-11-25']});
try {
 await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));
 const tools=await client.listTools();assert.equal(tools.tools.length,4);
 const models=await client.callTool({name:'sealedin_list_models',arguments:{limit:2}});assert.ok(!models.isError,models.content?.[0]?.text);assert.ok(models.structuredContent.total>0);
 const docs=await client.callTool({name:'sealedin_read_docs',arguments:{topic:'agents',length:200}});assert.ok(!docs.isError,docs.content?.[0]?.text);
 console.log(JSON.stringify({endpoint,tools:tools.tools.map(t=>t.name),models:models.structuredContent.total,docs:'ok',inference:'not exposed'}));
} finally {await client.close();}
