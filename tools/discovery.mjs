import {experience, notes, heroFacts} from './model-experience.mjs';
// Product pages and model pages share one content tree for HTML and Markdown.
// Called by sync_catalog before anything is written. No network or secrets here.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const catalog = createRequire(import.meta.url)('../site/assets/catalog.js');
const distribution = createRequire(import.meta.url)('../docs/mcp-distribution.json');
export const GENERATED = '<!-- generated:discovery -->';
const origin = 'https://sealedin.ai';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = s => s.replace(/<[^>]*>/g, '');
const link = (label, href) => `<a href="${href}">${esc(label)}</a>`;
const mdInline = s => s.replace(/<a href="([^"]+)">([^<]+)<\/a>/g, (_, href, label) => `[${label}](${href.startsWith('/') && !href.includes('.') && !href.includes('#') ? href + '.md' : href})`).replace(/<code>(.*?)<\/code>/g, '`$1`').replace(/<strong>(.*?)<\/strong>/g, '**$1**');
const p = text => ({html:`<p>${text}</p>`, md:mdInline(text)});
const code = (language, text) => ({html:`<pre><code>${esc(text)}</code></pre>`, md:'```' + language + '\n' + text + '\n```'});
const list = items => ({html:'<ul>' + items.map(t=>`<li>${t}</li>`).join('') + '</ul>', md:items.map(t=>'- ' + mdInline(t)).join('\n')});
function region(name, c, attrs = '') {
  const r = catalog.regions[name];
  return {html:`<div class="${name.includes('directory') ? 'cards' : ''}" data-catalog="${name}"${attrs}><!-- catalog:${name} -->\n${r.html(c).map(catalog.toHTML).join('\n')}\n<!-- /catalog:${name} --></div>`, md:`<!-- catalog:${name} -->\n\n${r.md(c)}\n\n<!-- /catalog:${name} -->`};
}
const section = (title, blocks, id) => ({html:`<section class="section"${id ? ` id="${id}"` : ''}><h2>${esc(title)}</h2>${blocks.map(b=>b.html).join('\n')}</section>`, md:`## ${title}\n\n${blocks.map(b=>b.md).join('\n\n')}`});
const faq = entries => section('Questions before your first call', entries.map(([q,a])=>({html:`<details><summary>${esc(q)}</summary><p>${a}</p></details>`,md:`### ${q}\n\n${mdInline(a)}`})), 'faq');
export const curlExample = (id, timeout = 600) => `curl --max-time ${timeout} https://api.sealedin.ai/v1/chat/completions \\\n  -H "Authorization: Bearer $SEALEDIN_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify({model:id,messages:[{role:'user',content:'Write a short opening scene set in a city at night.'}],max_tokens:256,stream:false},null,2)}'`;
function privacy() {
  return section('Full privacy for your prompts and responses', [
    p('Your prompts and responses stay inside confidential compute. SealedIn combines an Intel TDX gateway with attested inference infrastructure, with no prompt or response storage and no training on your conversations. Privacy is built into the route, not a paid account upgrade.'),
    p('The privacy promise covers model traffic. Your own application, external tools and payment route have separate boundaries. The website uses analytics; billing retains spend and balance per key. Read the ' + link('trust model', '/trust') + ' and ' + link('privacy policy', '/privacy') + ' for the architecture and assumptions.'),
  ], 'privacy');
}
function start(id, c) {
  const timeout = c.limits?.call_timeout_seconds || 600;
  return section('Make your first API call', [
    p('Already have a key? Set <code>SEALEDIN_KEY</code> in your local environment. The example uses a small output limit and disables streaming so the JSON response is easy to inspect. A successful call consumes credit.'),
    code('bash', curlExample(id, timeout)),
    p('For OpenAI SDKs, use <code>https://api.sealedin.ai/v1</code> as the base URL. For Anthropic-compatible clients, use <code>https://api.sealedin.ai</code>. Set the exact model ID shown above. General-purpose SDKs use HTTPS but do not perform SealedIn attestation verification automatically.'),
    p('For longer replies, use <code>stream: true</code>, read the stream to completion and allow the catalog call timeout. An early disconnect is not a guarantee of zero cost. See ' + link('agent setup with Python and JavaScript', '/agents') + ' and the ' + link('API reference', '/docs') + '.'),
  ], 'quickstart');
}
function buy(c) {
  const minimum = c.limits?.min_purchase_usd;
  return section('One key. No account.', [
    p('Buy prepaid API credit' + (minimum ? ` from $${esc(minimum)}` : '') + '. No email, password or card. Pay with USDC on Solana, Monero, Bitcoin or another supported coin. Credits do not expire and are not refundable.'),
    p('USDC on Solana uses the enclave purchase route. Other-coin purchases use an operator-run service outside the enclave, so the operator sees keys issued that way. ' + link('Compare payment routes', '/coins') + '.'),
    p(link('Get your API key', '/#buy') + ' · ' + link('Read setup instructions', '/agents') + ' · ' + link('See all models and prices', '/models')),
  ]);
}
function layout(page, shell) {
  const {slug,title,description,h1,lead,eyebrow,sections,modelId} = page;
  let head = shell.match(/<head>([\s\S]*?)<\/head>/)[1];
  head = head.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta[^>]+(?:name|property)="(?:description|og:title|og:description|og:url)"[^>]*>/g, '')
    .replace(/<link[^>]+rel="(?:canonical|alternate)"[^>]*>/g, '')
    .replace(/<style>[\s\S]*?<\/style>/g, '');
  if(modelId) head = '<link rel="preload" href="/assets/fonts/font-6.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/font-1.woff2" as="font" type="font/woff2" crossorigin>' + head;
  const breadcrumb = [{ '@type':'ListItem', position:1, name:'SealedIn', item:origin+'/' }];
  if(modelId) breadcrumb.push({'@type':'ListItem',position:2,name:'Models',item:origin+'/models'});
  breadcrumb.push({'@type':'ListItem',position:breadcrumb.length+1,name:h1,item:origin+'/'+slug});
  const schema = JSON.stringify({'@context':'https://schema.org','@graph':[
    {'@type':'WebPage','@id':origin+'/'+slug,url:origin+'/'+slug,name:title,description,isPartOf:{'@id':origin+'/#website'}},
    {'@type':'BreadcrumbList',itemListElement:breadcrumb},
    ...(slug==='mcp' ? [{'@type':'SoftwareApplication',name:'SealedIn MCP server',url:origin+'/mcp',applicationCategory:'DeveloperApplication',operatingSystem:'Node.js 22+',softwareVersion:distribution.npmVersion,...(distribution.npmPublished ? {downloadUrl:'https://www.npmjs.com/package/'+distribution.npmName} : {})}] : [])
  ]}).replace(/</g, '\\u003c');
  const hash = createHash('sha256').update(schema).digest('base64');
  head = head.replace("script-src 'self'", `script-src 'self' 'sha256-${hash}'`);
  head += `\n<meta name="description" content="${esc(description)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${origin}/${slug}">\n<link rel="canonical" href="${origin}/${slug}"><link rel="alternate" type="text/markdown" href="/${slug}.md"><link rel="stylesheet" href="/assets/fonts.css"><link rel="stylesheet" href="/assets/discovery.css">${modelId ? '<link rel="stylesheet" href="/assets/model-page.css">' : ''}<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><script type="application/ld+json">${schema}</script>\n`;
  const nav = `<header><a class="brand" href="/">SealedIn</a><nav aria-label="Main"><a href="/uncensored-ai-api">Uncensored API</a><a href="/abliterated-ai-api">Abliterated API</a><a href="/models">Models</a><a href="/agents">For agents</a><a href="/mcp">MCP</a><a href="/trust">Privacy</a></nav></header>`;
  const actionsHtml = page.actionsHtml || '<a class="button" href="/#buy">Get your API key</a><a class="button secondary" href="#quickstart">Try the API</a>';
  const actionsMd = page.actionsMd || '[Get your API key](https://sealedin.ai/#buy) · [Try the API](#make-your-first-api-call)';
  const sealHtml = page.seal || 'Full prompt privacy · Zero prompt retention · No account';
  const sealMd = page.seal || 'Full prompt privacy. Zero prompt retention. No account.';
  const intro = `<section class="hero"><p class="breadcrumb"><a href="/">SealedIn</a> / ${modelId ? '<a href="/models">Models</a> / ' : ''}${esc(eyebrow)}</p><p class="eyebrow">${esc(eyebrow)}</p><h1>${esc(h1)}</h1><p class="lead">${lead}</p><div class="buttons">${actionsHtml}</div><p class="seal">${esc(sealHtml)}</p>${page.heroFacts?.html || ''}</section>`;
  const footer = `<footer><span>SealedIn · Private inference.</span><nav aria-label="Footer"><a href="/docs">API reference</a><a href="/${slug}.md">Markdown</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a><a href="/support">Support</a></nav></footer>`;
  const marker = modelId ? `\n<!-- model-id: ${modelId} -->` : '';
  return {html:`<!doctype html>\n${GENERATED}${marker}\n<html lang="en"><head>${head}</head><body><a class="skip" href="#main">Skip to content</a><p class="beta">Beta. Check model availability and compatibility before production use.</p>${nav}<main id="main" class="wrap">${intro}${modelId ? `<nav class="section-nav" aria-label="On this page"><a href="#specifications">Specifications</a><a href="#calculator">Cost calculator</a><a href="#quickstart">Quickstart</a><a href="#compare">Compare</a><a href="#privacy">Privacy</a></nav>` : ''}${sections.map(b=>b.html).join('\n')}</main>${footer}${modelId ? `<div id="model-app" hidden data-model-id="${esc(modelId)}" data-snapshot="${esc(JSON.stringify(page.snapshot))}"></div><script type="module" src="/assets/model-page.mjs"></script>` : ''}</body></html>\n`,md:`${GENERATED}${marker}\n# ${h1}\n\n${strip(lead)}\n\n${sealMd}\n\n${page.heroFacts?.md || ''}\n\nBeta. Check model availability and compatibility before production use.\n\n${actionsMd}\n\n${sections.map(b=>b.md).join('\n\n')}\n`};
}
function modelAngle(m) {
  const n=catalog.label(m);
  if(m.provider==='class') return `${n} combines a stable API model ID with ordered upstream failover. Use it when you want the route to recover from an upstream failure before a response begins. The variants behind the class are listed below.`;
  if(m.uncensored) return `${n} is an uncensored option in the private SealedIn API. Select this exact provider-prefixed ID when you want the catalogued variant rather than a class that can switch upstreams. Evaluate it on your writing, analysis or developer workflow before production use.`;
  if(/Qwen/i.test(n)) return `${n} is a standard Qwen option for your private API integration. Compare it with the uncensored Qwen class on your own tasks; they are separate routes with different variants and prices.`;
  if(/Gemma/i.test(n)) return `${n} is a standard Gemma route. Compare its published limits and token prices with the other Gemma variants before selecting an ID. The Heretic variant is listed separately as uncensored.`;
  if(/DeepSeek/i.test(n)) return `${n} is the standard DeepSeek route on NEAR AI. It is distinct from the uncensored class with automatic fallback. Choose the standard route when you want this catalogued upstream variant.`;
  if(/GLM/i.test(n)) return `${n} is a standard GLM route. It is distinct from GLM's uncensored variant in the catalog. Use the exact ID below in either supported API format, and compare the results on your own workload.`;
  return `${n} is available through the private SealedIn API on ${m.provider === 'nearai' ? 'NEAR AI Cloud' : 'Chutes'}. Compare its input and output limits, price per token and actual responses with the other models before choosing it for your application.`;
}
export function discoveryPages(c, shell) {
  const pages = new Map();
  const add=page=>{const out=layout(page,shell);pages.set(page.slug+'.html',out.html);pages.set(page.slug+'.md',out.md);};
  add(mcpPage());
  add(codingAgentPage(c));
  const uncensored=c.models.filter(m=>m.uncensored===true), abliterated=c.models.filter(catalog.abliterated);
  const chosen=(uncensored[0]||c.models[0]).id;
  add({slug:'uncensored-ai-api',title:'Uncensored AI API: Private Models, Pricing & Setup | SealedIn',description:'Use uncensored AI models through a private, OpenAI- and Anthropic-compatible API. Compare model IDs, prices and routes. No account required.',h1:'Uncensored AI API. Fully private.',eyebrow:'Uncensored AI API',lead:'Build with uncensored models without giving up prompt privacy. One API key, familiar OpenAI and Anthropic formats, and confidential inference from gateway to model.',sections:[
    section('Choose your uncensored model',[p('These routes are marked uncensored in the current SealedIn catalog. Prices are in USD per million tokens. Open a model page for its exact ID, input and output limits, and upstream route.'),region('uncensored-directory',c)],'models'),
    privacy(),
    section('An API for your application',[list(['Creative applications: evaluate tone, character consistency and long-form writing on your own briefs.','Research and analysis: work with supplied material and test factual accuracy separately from refusal behavior.','Developer tools: use a familiar client, explicit model selection and an output budget. Tool support depends on the selected model.']),p('Uncensored describes model behavior, not a guarantee that every request is answered or that every answer is correct. Your application remains responsible for its own rules and downstream tool use. Read ' + link('how to evaluate uncensored models', '/blog-uncensored-llm-evaluation') + '.')]),
    start(chosen,c),buy(c),
    faq([['Is this OpenAI-compatible?','Yes, use the Chat Completions endpoint with a SealedIn key and exact catalog ID. Compatibility does not imply support for every OpenAI endpoint or every optional feature on every model.'],['Is uncensored the same as abliterated?','No. Uncensored is a behavior label. Abliterated describes a model modification. See the ' + link('abliterated API routes', '/abliterated-ai-api') + ' for upstream variants identified that way.'],['Are prompts stored?','SealedIn does not store prompts or responses. Billing retains spend and balance; the website and payment routes have separate data handling described in the privacy policy.'],['Can I switch models?','Yes. Change the model ID while keeping the same endpoint and key. Check your key’s available models with GET /v1/models.']])
  ]});
  add({slug:'abliterated-ai-api',title:'Abliterated AI API: Private Routes, Models & Pricing | SealedIn',description:'Access API routes with abliterated upstream variants through SealedIn. Compare exact model IDs, prices, privacy and fallback behavior before integration.',h1:'Abliterated AI API. Private by design.',eyebrow:'Abliterated AI API',lead:'Access routes with abliterated model variants through one private API. See which upstream is selected, understand the fallback, and connect your existing client.',sections:[
    section('Routes with abliterated variants',[p('The catalog identifies these routes by an upstream ID containing “abliterated”. This identifies the advertised variant, not an independent verification of its weights or modification method. The model pages show the ordered upstreams and current prices.'),region('abliterated-directory',c)],'models'),
    section('Know which variant answers',[p('A class ID represents an ordered route. If its first upstream fails before the response starts, the gateway can use the next member. Members can have different weights. The response’s model field identifies the upstream that answered.'),p('An abliterated primary does not mean every fallback is the same abliterated model. Do not rely on the class to pin exact weights. If your application needs a particular revision, confirm an available direct route and its provenance before use.'),p('Abliteration and privacy describe different properties. Model behavior depends on the variant; confidentiality depends on the route. SealedIn provides the private route. For the distinction, read the ' + link('uncensored and abliterated API guide','/blog-uncensored-llm-api') + '.')]),
    privacy(),start((abliterated[0]||c.models[0]).id,c),buy(c),
    faq([['Which API format do I use?','Use OpenAI Chat Completions or Anthropic Messages with the exact public class ID. Upstream names in the route table are not interchangeable with public model IDs.'],['Can the answer still be a refusal?','Yes. A behavioral label is not a promise of zero refusals, correctness or suitability for every task. Test the exact route against your application’s acceptance criteria.'],['Does attestation prove the model weights?','No. The trust model explains what the gateway and upstream checks establish. Catalog identity and model-weight provenance are separate from prompt privacy.'],['Where are all uncensored models?','The ' + link('uncensored AI API catalog','/uncensored-ai-api') + ' includes uncensored routes whether or not an upstream is labelled abliterated.']])
  ]});
  const seen=new Set();
  for(const m of c.models){
    const slug=catalog.modelSlug(m), name=catalog.label(m);
    if(seen.has(slug)) throw new Error('model URL collision: '+slug);seen.add(slug);
    const context={...c,page_model_id:m.id};
    const e=experience(m,c);
    add({slug,modelId:m.id,snapshot:{models:c.models.map(x=>({...x,slug:catalog.modelSlug(x)}))},heroFacts:heroFacts(m),title:`${name} API: Pricing, Limits & Private Access | SealedIn`,description:`${name} API on SealedIn: compare token pricing and limits, estimate costs, inspect the route and connect with Python, JavaScript or cURL.`,h1:`${name} API`,eyebrow:m.uncensored?'Uncensored model · Private API':'Standard model · Private API',lead:notes(m).lead || notes(m).overview,seal:'OpenAI & Anthropic formats · Prepaid access · Documented trust boundaries',actionsMd:'[Get your API key](https://sealedin.ai/#buy) · [View API examples](#your-first-request)',actionsHtml:'<a class="button" data-event="get_api_key_click" href="/#buy">Get your API key</a><a class="button secondary" data-event="try_model_click" href="#quickstart">View API examples</a>',sections:[
      e.assurance,e.overview,
      section('Model details and pricing',[region('model-details',context,` data-model-id="${esc(m.id)}"`),p('Catalog input and output limits are separate ceilings. Model identity is a catalog claim, not attestation of model weights.')],'specifications'),
      ...(e.reference?[e.reference]:[]),e.behavior,e.pricing,e.quickstart,e.compare,e.privacy,e.evaluate,e.faq,buy(c),e.sources
    ]});
  }
  return pages;
}

function mcpPage() {
  return {slug:'mcp',title:'SealedIn MCP Server: Models, Docs & Private AI Tools',description:'Connect Claude Code, Cursor and other MCP clients to SealedIn. Browse live models and prices without a key, read docs and optionally run private inference.',h1:'SealedIn MCP server.',eyebrow:'Official MCP server',lead:'Private AI without an account, email or registration. Discover uncensored models, abliterated routes and live prices through remote MCP. Use the local client and a prepaid key for inference.',seal:'Remote HTTP · Local stdio · Live model discovery',actionsHtml:'<a class="button" href="#quickstart">Connect your agent</a><a class="button secondary" href="https://github.com/sealedin/sealedin.github.io/tree/main/mcp">View source</a>',actionsMd:'[Connect your agent](#connect-your-mcp-client) · [View source](https://github.com/sealedin/sealedin.github.io/tree/main/mcp)',sections:[
    section('How the router protects requests',[
      p("The inference gateway runs inside Intel TDX, terminates TLS inside the enclave and encrypts requests to CPU/GPU environments whose attestation it checks. The public catalog needs no key. Hardware, upstream deployment and documented beta access assumptions remain part of the trust model."),
      p("The MCP adapter uses HTTPS and does not independently verify attestation. Privacy also depends on the documented hardware and upstream trust assumptions and the data handling of your connected AI assistant." + ' See the ' + link('gateway documentation','https://github.com/sealedin/gateway#sealedin-gateway') + '.'),
    ]),
    section('Useful before your first API call',[
      list(['Browse live model IDs, prices and context limits. Filter uncensored models and routes with an abliterated upstream.', 'Inspect an exact model and its ordered fallback routes.', 'Search the official documentation and read source excerpts.', 'Check your prepaid balance with a locally configured key.', 'Enable bounded, billable text inference explicitly when you need it.']),
      p('Discovery needs no account or key. Choose the remote Streamable HTTP endpoint or the local stdio client. The hosted endpoint exposes public discovery only; balance and inference tools run locally.')
    ]),
    section('Connect your MCP client',[
      p('For hosted public discovery, add this URL to a client that supports Streamable HTTP. No authentication is required:'),
      code('text',distribution.remoteUrl),
      p('Claude Code:'),code('bash','claude mcp add --transport http sealedin ' + distribution.remoteUrl),
      p('Cursor and other URL-based MCP clients:'),code('json',JSON.stringify({mcpServers:{sealedin:{url:distribution.remoteUrl}}},null,2)),
      p('For Claude or ChatGPT custom connectors, use the same URL with no authentication where your account and workspace allow custom connectors. Do not send API keys or private prompts to the hosted discovery service.'),
      p('Ask your assistant: “List SealedIn’s uncensored models with their current prices.” These tools supplement the host assistant; they do not replace its underlying model.')
    ],'quickstart'),
    section('Local client for private model calls', distribution.npmPublished ? [
      p('Requires Node.js 22 or later. The official npm package is ' + link(distribution.npmName,'https://www.npmjs.com/package/'+distribution.npmName) + '. Pin a version for reproducible setup:'),
      code('bash','claude mcp add --transport stdio sealedin -- npx -y '+distribution.npmName+'@'+distribution.npmVersion),
      code('json',JSON.stringify({mcpServers:{sealedin:{command:'npx',args:['-y',distribution.npmName+'@'+distribution.npmVersion]}}},null,2)),
      p('Configure the key and inference limits locally as described below. Running npx directly starts a protocol server that waits on stdin, not an interactive chat.')
    ] : [
      p('The local client supports private model calls. While npm publication is pending, install the official source with Node.js 22 or later:'),
      code('bash','git clone https://github.com/sealedin/sealedin.github.io.git\ncd sealedin.github.io\nnpm ci --prefix mcp --ignore-scripts'),
      code('json',JSON.stringify({mcpServers:{sealedin:{command:'node',args:['/absolute/path/sealedin.github.io/mcp/src/cli.mjs']}}},null,2))
    ]),
    section('The tools your agent gets',[
      list(['<code>sealedin_list_models</code>: live catalog, prices and route filters.', '<code>sealedin_get_model</code>: details for one exact public model ID.', '<code>sealedin_search_docs</code>: documentation excerpts with source URLs.', '<code>sealedin_read_docs</code>: paginated reference pages.', '<code>sealedin_get_balance</code>: spend and remaining credit; available with a local key.', '<code>sealedin_chat</code>: billable text inference; available only after explicit opt-in.']),
      p('The official API, agent, privacy, trust and model guides are also exposed as MCP resources. An abliterated-route filter matches the catalog’s upstream names. It does not independently verify model weights; class failover can select another variant.')
    ]),
    section('Turn on inference when you need it',[
      p('Use your MCP client’s local environment or secret configuration. Set <code>SEALEDIN_KEY</code> to your existing key and <code>SEALEDIN_ENABLE_INFERENCE=1</code> to expose the chat tool. Never paste the key into a conversation or tool argument. Restart the server after changing these settings.'),
      list(['<code>SEALEDIN_MAX_CALLS</code>: attempted paid calls per process, default 1.', '<code>SEALEDIN_MAX_OUTPUT_TOKENS</code>: maximum requested output per call, default 1024.', 'Every call requires an exact model ID, text messages and an explicit max_tokens value.', 'One inference call at a time. No automatic retries, purchases or top-ups.']),
      p('Input tokens also cost money. These limits are not a dollar cap, and restarting resets the call counter. The gateway enforces the key’s prepaid budget; use a separately funded key for a persistent spending boundary. Failed or cancelled submitted requests retain their call slot because they may have consumed credit. Allow your MCP host enough time for the catalog’s call timeout.')
    ]),
    section('Keep the privacy boundary clear',[
      p('The local adapter sends inference directly to SealedIn. It opens no network listener, adds no telemetry and does not persist prompts, responses or keys. The public remote endpoint is hosted on Vercel and handles discovery only; hosting request metadata follows the hosting provider’s policy. Credentials are never sent to documentation pages, and HTTP redirects are refused.'),
      p('Your MCP host and its assistant still receive the prompts and tool results. Their retention policies apply to that conversation. This adapter uses ordinary HTTPS and does not independently verify enclave attestation or the signed catalog. Read the ' + link('trust model','/trust') + ' and ' + link('privacy policy','/privacy') + '.'),
      p('Source, configuration details and tests: ' + link('MCP README','https://github.com/sealedin/sealedin.github.io/tree/main/mcp') + '. Direct SDK integration: ' + link('agent reference','/agents') + '. ' + link('Connect coding agents','/coding-agents') + '.')
    ])
  ]};
}

function codingAgentPage(c) {
  const model = c.models.find(m => m.id === 'chutes/zai-org/GLM-5.2-TEE') || c.models[0];
  return {slug:'coding-agents', title:'Use SealedIn with coding agents | SealedIn', description:'Connect Goose, Pi, Continue, Cline, OpenCode and Kilo to SealedIn with downloadable provider configurations.', h1:'Use SealedIn with coding agents', eyebrow:'API integrations', lead:'Bring your SealedIn API key to your coding assistant. These configurations contain the current public catalog and use the OpenAI-compatible inference endpoint.', sections:[
    section('Before connecting',[
      p('Use an existing prepaid key from ' + link('SealedIn','/#buy') + '. Set <code>SEALEDIN_API_KEY</code> locally; never commit the key. Downloaded files contain environment references, not credentials. Back up existing configuration and merge the SealedIn entry instead of replacing other providers.'),
      p('Configuration formats were checked against current client documentation. No paid end-to-end agent session was run. A local configuration adds the provider to your client; it does not mean an upstream catalog PR has been accepted.'),
      p('Downloads refresh from the public catalog during site builds. Re-download to update prices and models. Image and reasoning capabilities are reviewed by exact route; newly listed routes use conservative defaults until reviewed. Model availability can change between downloads.')
    ]),
    section('Goose',[
      p('Download ' + link('sealedin-goose.json','/sealedin-goose.json') + ' into <code>~/.config/goose/custom_providers/</code> on macOS/Linux, or <code>%APPDATA%\\Block\\goose\\config\\custom_providers\\</code> on Windows. Set <code>SEALEDIN_API_KEY</code>, then select SealedIn in Goose Desktop or run:'),
      code('bash','goose session start --provider sealedin --model ' + model.id),
      p('Goose expects the complete <code>/v1/chat/completions</code> URL. The download supplies it and enables streaming. Its cost fields are USD per token. See ' + link('Goose custom providers','https://github.com/aaif-goose/goose/blob/main/documentation/docs/getting-started/providers.md#configure-custom-provider') + '.')
    ],'goose'),
    section('Pi',[
      p('Download ' + link('sealedin-pi.json','/sealedin-pi.json') + ' and merge <code>providers.sealedin</code> into <code>~/.pi/agent/models.json</code> (or the agent directory selected by your Pi installation). Set <code>SEALEDIN_API_KEY</code>, open <code>/model</code> and choose SealedIn.'),
      p('The configuration uses <code>openai-completions</code> and disables unsupported store, strict-tool and reasoning-effort fields. A thinking-level selector does not control SealedIn reasoning. The listed reasoning models use their server defaults. See ' + link('Pi model configuration','https://github.com/badlogic/pi-mono/blob/main/packages/coding-agent/docs/models.md') + '.')
    ],'pi'),
    section('Continue',[
      p('Download ' + link('sealedin-continue.yaml','/sealedin-continue.yaml') + '. For a fresh setup, use it as <code>~/.continue/config.yaml</code>; otherwise merge its <code>models</code> entries into your existing configuration. The file uses JSON syntax, which is valid YAML. Set <code>SEALEDIN_API_KEY</code> in your local Continue secrets file <code>~/.continue/.env</code>, then reload Continue and select a SealedIn model.'),
      p('These are chat, edit and apply models, with tool use declared for reviewed routes. No embedding or autocomplete endpoint is implied. See ' + link('Continue configuration','https://docs.continue.dev/reference') + '.')
    ],'continue'),
    section('Cline',[
      p('In API provider settings choose <strong>OpenAI Compatible</strong>. Enter base URL <code>https://api.sealedin.ai/v1</code>, paste your prepaid API key into the key field, and set the exact model ID below. Enable streaming. Model IDs include provider prefixes and are case-sensitive.'),
      code('text',model.id),
      p('Use the context limit and prices from the ' + link('model catalog','/models') + ' for the selected route. Do not copy upstream cache discounts or reasoning-effort switches. Choose a vision-capable route before enabling image input. A native provider proposal is tracked in ' + link('Cline discussion #16193','https://github.com/cline/cline/discussions/16193') + '.')
    ],'cline'),
    section('OpenCode and Kilo',[
      p('Download ' + link('sealedin-opencode.json','/sealedin-opencode.json') + ' and merge <code>provider.sealedin</code> into the client configuration. For OpenCode this is <code>~/.config/opencode/opencode.json</code>; in Kilo use its own configuration file. Set <code>SEALEDIN_API_KEY</code> before launching the client, then choose SealedIn and a model.'),
      p('Both clients consume models.dev data. The ' + link('models.dev submission','https://github.com/anomalyco/models.dev/pull/17564') + ' covers the built-in catalog after upstream acceptance and refresh. This custom configuration works independently of that submission.')
    ],'opencode'),
    section('Crush',[
      p('A full provider entry and catalog sync have been submitted to ' + link('Catwalk #910','https://github.com/charmbracelet/catwalk/pull/910') + ', the catalog used by Crush. Until that is accepted and reaches your client, use Crush’s documented custom OpenAI-compatible provider setup with <code>https://api.sealedin.ai/v1</code> and an exact model ID.')
    ],'crush'),
    section('Costs and data handling',[
      p('Inference spends your prepaid balance. Downloads use SealedIn input/output prices; Pi and Goose estimate cached input at the normal input rate because SealedIn does not publish cache discounts. This is a conservative estimate, not a separate cache tariff.'),
      p('These clients use HTTPS and do not independently verify SealedIn attestation. Their local history, tool execution, telemetry and any external services have their own data handling. Read the ' + link('SealedIn trust model','/trust') + ' and your client settings before sending private code.'),
      p('If authentication fails, check your key and balance. If a model is unavailable, download the latest catalog. Request timeouts can still incur charges; avoid automatic retry loops. See the ' + link('API reference','/docs') + '.')
    ])
  ]};
}
