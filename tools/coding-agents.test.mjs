import test from 'node:test';
import assert from 'node:assert/strict';
import { codingAgentConfigs } from './coding-agents.mjs';
const model = {id:'chutes/zai-org/GLM-5.2-TEE',name:'GLM',input_usd_per_mtok:'1.25',output_usd_per_mtok:'3.95',max_input_tokens:1048576,max_output_tokens:65535};
test('client formats preserve exact IDs, units, env references and output limits',()=>{
 const configs=codingAgentConfigs({models:[model]});
 const goose=JSON.parse(configs.get('sealedin-goose.json'));
 assert.equal(goose.base_url,'https://api.sealedin.ai/v1/chat/completions');
 assert.equal(goose.models[0].name,model.id);assert.equal(goose.models[0].input_token_cost,0.00000125);
 assert.equal(goose.models[0].output_token_cost,0.00000395);assert.equal(goose.api_key_env,'SEALEDIN_API_KEY');
 const pi=JSON.parse(configs.get('sealedin-pi.json')).providers.sealedin;
 assert.equal(pi.apiKey,'$SEALEDIN_API_KEY');assert.equal(pi.models[0].cost.input,1.25);
 assert.equal(pi.models[0].maxTokens,16384);assert.equal(pi.compat.supportsReasoningEffort,false);
 const continuation=JSON.parse(configs.get('sealedin-continue.yaml'));
 assert.equal(continuation.models[0].apiKey,'${{ secrets.SEALEDIN_API_KEY }}');
 assert.equal(continuation.models[0].apiBase,'https://api.sealedin.ai/v1/');
 assert.deepEqual(continuation.models[0].capabilities,['tool_use']);
 const oc=JSON.parse(configs.get('sealedin-opencode.json')).provider.sealedin;
 assert.equal(oc.models[model.id].limit.context,1048576);
 assert.equal(oc.options.apiKey,'{env:SEALEDIN_API_KEY}');
});
test('new IDs remain available without inheriting unreviewed features',()=>{
 const configs=codingAgentConfigs({models:[{...model,id:'new/vision-reasoner',max_output_tokens:1024}]});
 const pi=JSON.parse(configs.get('sealedin-pi.json')).providers.sealedin.models[0];
 assert.equal(pi.id,'new/vision-reasoner');assert.deepEqual(pi.input,['text']);assert.equal(pi.reasoning,false);assert.equal(pi.maxTokens,1024);
 const continuation=JSON.parse(configs.get('sealedin-continue.yaml')).models[0];assert.deepEqual(continuation.capabilities,[]);
});
test('refuse invalid catalogs before writing downloads',()=>{
 assert.throws(()=>codingAgentConfigs({models:[]}));
 assert.throws(()=>codingAgentConfigs({models:[model,model]}));
 for(const field of ['input_usd_per_mtok','output_usd_per_mtok']) for(const value of ['','NaN','-1','Infinity']) assert.throws(()=>codingAgentConfigs({models:[{...model,[field]:value}]}));
 for(const field of ['max_input_tokens','max_output_tokens']) for(const value of [0,-1,1.5]) assert.throws(()=>codingAgentConfigs({models:[{...model,[field]:value}]}));
});
