// Downloadable provider configurations. Prices and limits come from the catalog;
// capabilities require an exact-route review and are not inferred from names.
import { createRequire } from 'node:module';
const reviewed = createRequire(import.meta.url)('../docs/coding-agent-capabilities.json');
const baseUrl = 'https://api.sealedin.ai/v1';
const json = value => JSON.stringify(value, null, 2) + '\n';

export function codingAgentConfigs(c) {
  const seen = new Set();
  const models = c.models.map(m => {
    const input = Number(m.input_usd_per_mtok), output = Number(m.output_usd_per_mtok);
    if (!m.id || seen.has(m.id) || !m.input_usd_per_mtok || !m.output_usd_per_mtok || !Number.isFinite(input) || !Number.isFinite(output) || input < 0 || output < 0 || !Number.isSafeInteger(m.max_input_tokens) || m.max_input_tokens <= 0 || !Number.isSafeInteger(m.max_output_tokens) || m.max_output_tokens <= 0) throw new Error('Invalid coding-agent catalog model: ' + m.id);
    seen.add(m.id);
    return {...m, input, output, capabilities: reviewed[m.id], maxTokens: Math.min(16384, m.max_output_tokens)};
  });
  if (!models.length) throw new Error('Empty coding-agent catalog');
  const goose = {
    name: 'sealedin', engine: 'openai', display_name: 'SealedIn',
    description: 'SealedIn OpenAI-compatible inference', api_key_env: 'SEALEDIN_API_KEY',
    base_url: baseUrl + '/chat/completions', timeout_seconds: 600, supports_streaming: true, requires_auth: true,
    models: models.map(m => ({name: m.id, context_limit: m.max_input_tokens,
      input_token_cost: m.input / 1e6, output_token_cost: m.output / 1e6,
      cache_read_token_cost: m.input / 1e6, cache_write_token_cost: m.input / 1e6})),
  };
  const pi = {$schema: 'https://pi.dev/schemas/models.schema.json', providers: {sealedin: {
    name: 'SealedIn', baseUrl, api: 'openai-completions', apiKey: '$SEALEDIN_API_KEY', authHeader: true,
    compat: {supportsStore: false, supportsDeveloperRole: false, supportsReasoningEffort: false, supportsStrictMode: false, maxTokensField: 'max_tokens'},
    models: models.map(m => ({id: m.id, name: m.name, reasoning: m.capabilities?.reasoning ?? false,
      input: m.capabilities?.vision ? ['text','image'] : ['text'], contextWindow: m.max_input_tokens, maxTokens: m.maxTokens,
      cost: {input:m.input, output:m.output, cacheRead:m.input, cacheWrite:m.input}})),
  }}};
  // JSON is a YAML 1.2 subset accepted by Continue's config.yaml parser.
  const continuation = {name:'SealedIn',version:'1.0.0',schema:'v1',models:models.map(m => ({
    name: 'SealedIn: ' + m.name, provider:'openai', model:m.id,
    apiBase:baseUrl+'/', apiKey:'${{ secrets.SEALEDIN_API_KEY }}', roles:['chat','edit','apply'],
    capabilities:m.capabilities ? (m.capabilities.vision ? ['tool_use','image_input'] : ['tool_use']) : [],
    defaultCompletionOptions:{contextLength:m.max_input_tokens,maxTokens:m.maxTokens},
    requestOptions:{timeout:600000},
  }))};
  const opencode = {$schema:'https://opencode.ai/config.json',provider:{sealedin:{
    name:'SealedIn',npm:'@ai-sdk/openai-compatible',env:['SEALEDIN_API_KEY'],
    options:{baseURL:baseUrl,apiKey:'{env:SEALEDIN_API_KEY}'},
    models:Object.fromEntries(models.map(m => [m.id,{name:m.name,
      limit:{context:m.max_input_tokens,output:m.max_output_tokens},cost:{input:m.input,output:m.output},
      ...(m.capabilities ? {reasoning:m.capabilities.reasoning,tool_call:true,
        modalities:{input:m.capabilities.vision?['text','image']:['text'],output:['text']}} : {})}]))},}};
  return new Map([
    ['sealedin-goose.json',json(goose)],['sealedin-pi.json',json(pi)],
    ['sealedin-continue.yaml',json(continuation)],['sealedin-opencode.json',json(opencode)],
  ]);
}
