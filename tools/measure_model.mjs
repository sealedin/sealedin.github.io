#!/usr/bin/env node
// Optional single-call measurement. No paid call without --run and an explicit estimate budget.
import {writeFileSync} from 'node:fs';
import {notes} from './model-experience.mjs';
const args=process.argv.slice(2),get=k=>args[args.indexOf(k)+1];
if(!args.includes('--model')||!args.includes('--budget-usd')||!args.includes('--out'))throw new Error('Usage: SEALEDIN_KEY=... node tools/measure_model.mjs --model PUBLIC_ID --budget-usd 0.02 --out result.json [--run]');
const budget=Number(get('--budget-usd'));if(!Number.isFinite(budget)||budget<=0)throw new Error('Budget must be positive.');
const catalogResponse=await fetch('https://api.sealedin.ai/v1/catalog',{signal:AbortSignal.timeout(20000),redirect:'error'});
if(!catalogResponse.ok)throw new Error('Catalog unavailable.');
const catalog=await catalogResponse.json(),model=catalog.models.find(m=>m.id===get('--model'));
if(!model)throw new Error('Exact public model ID not found.');
const prompt=notes(model).prompt,max_tokens=256;
// Conservative text-byte estimate plus allowance for role/template tokens; not a hard billing cap.
const estimated=( (Buffer.byteLength(prompt)+1024)*Number(model.input_usd_per_mtok)+max_tokens*Number(model.output_usd_per_mtok))/1e6;
if(!Number.isFinite(estimated)||estimated>budget)throw new Error('Conservative estimate exceeds the supplied budget.');
if(!args.includes('--run')){console.log(JSON.stringify({model:model.id,max_tokens,estimated_usd:estimated,note:'Dry run. Add --run for one billable request. Use a separately funded key for a hard prepaid boundary.'}));process.exit(0);}
if(!process.env.SEALEDIN_KEY)throw new Error('SEALEDIN_KEY is required locally.');
const started=performance.now(),at=new Date().toISOString();
const response=await fetch('https://api.sealedin.ai/v1/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout((catalog.limits?.call_timeout_seconds||600)*1000),headers:{'Authorization':'Bearer '+process.env.SEALEDIN_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:model.id,messages:[{role:'user',content:prompt}],max_tokens,stream:false})});
if(!response.ok)throw new Error('HTTP '+response.status+'. No automatic retry; the attempt may have consumed credit.');
const result=await response.json();
const record={tested_at:at,requested_model:model.id,returned_model:result.model,prompt,parameters:{max_tokens,stream:false},total_latency_ms:Math.round(performance.now()-started),usage:result.usage||null,response:result.choices?.[0]?.message?.content||null,methodology:'One non-streaming request. Total latency includes network and JSON transfer. Not TTFT or tokens/second; no quality score. No retries. Default upstream sampling settings.',catalog_rates:{input:model.input_usd_per_mtok,output:model.output_usd_per_mtok}};
writeFileSync(get('--out'),JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});console.log('Saved one local measurement. Review before publishing.');
