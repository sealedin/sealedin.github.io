// Render the agent reference without changing its words. Catalog comments remain live hooks.
import { readFileSync, writeFileSync } from 'node:fs';
const target = new URL('../site/agents.html', import.meta.url);
const md = readFileSync(new URL('../site/agents.md',import.meta.url),'utf8');
let shell=readFileSync(target,'utf8');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
let body=esc(md).replace(/^# (.+)$/m,'<h1 style="display:inline;font:inherit;margin:0"># $1</h1>').replace(/^## (.+)$/gm,'<h2 style="display:inline;font:inherit;margin:0">## $1</h2>');
body=body.replace(/&lt;!-- catalog:([a-z-]+) --&gt;([\s\S]*?)&lt;!-- \/catalog:\1 --&gt;/g,(_,name,inner)=>`<span data-catalog="${name}"><!-- catalog:${name} -->${inner}<!-- /catalog:${name} --></span>`);
shell=shell.replace(/<main\b[^>]*>[\s\S]*?<\/main>/,`<main style="margin:auto;padding:28px 20px;max-width:1000px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;line-height:1.7;color:#1A1714;background:#FFFFFF;white-space:pre-wrap;overflow-wrap:anywhere">${body}</main>`);
shell=shell.replace(/LLM API for agents: buy a key over x402 · SealedIn/g,'Private AI API for Agents: Setup, Models &amp; Tools | SealedIn').replace(/Endpoints, models and prices for software agents\. Buy a key with USDC on Solana over x402, no account, then call the OpenAI or Anthropic format API\./g,'Connect an agent with an existing SealedIn key. Python and JavaScript setup, models, streaming, errors and optional x402 purchase.');
writeFileSync(target,shell);
