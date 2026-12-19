import { z } from 'zod';

export class SafeError extends Error {}
export const API = 'https://api.sealedin.ai';
export const DOCS = Object.freeze({
  agents: 'https://sealedin.ai/agents.md',
  api: 'https://sealedin.ai/docs.md',
  privacy: 'https://sealedin.ai/privacy.md',
  trust: 'https://sealedin.ai/trust.md',
  models: 'https://sealedin.ai/models.md',
  uncensored: 'https://sealedin.ai/uncensored-ai-api.md',
  abliterated: 'https://sealedin.ai/abliterated-ai-api.md',
});
const price = z.union([z.number(), z.string().regex(/^\d+(\.\d+)?$/)])
  .transform(Number).pipe(z.number().finite().nonnegative());
const modelSchema = z.object({
  id: z.string().min(1).max(300), name: z.string().max(300),
  provider: z.string().max(100), upstream_id: z.string().max(300),
  uncensored: z.boolean().optional(), tier: z.string().max(100).optional(),
  max_input_tokens: z.number().int().positive(), max_output_tokens: z.number().int().positive(),
  input_usd_per_mtok: price, output_usd_per_mtok: price,
  members: z.array(z.object({provider:z.string(), upstream_id:z.string()})).max(100).optional(),
});
const catalogSchema = z.object({
  models: z.array(modelSchema).max(10000),
  limits: z.object({call_timeout_seconds:z.number().int().positive().max(3600).optional()}).optional(),
  issued_at: z.number().optional(),
});

// Only fixed service origins are used. No tool accepts URLs, credentials or headers.
export class SealedInAPI {
  constructor({key = '', fetchImpl = fetch} = {}) { this.key = key; this.fetch = fetchImpl; }
  async request(url, {authenticated = false, body, timeout = 20000, json = true, signal} = {}) {
    if (authenticated && !this.key) throw new SafeError('Configure SEALEDIN_KEY locally. Never paste a key into a tool argument.');
    const headers = {Accept:json ? 'application/json' : 'text/markdown'};
    if (authenticated) headers.Authorization = `Bearer ${this.key}`;
    if (body) headers['Content-Type'] = 'application/json';
    let response;
    try {
      response = await this.fetch(url, {
        method:body ? 'POST' : 'GET', headers, body:body ? JSON.stringify(body) : undefined,
        redirect:'error', signal:signal ? AbortSignal.any([signal, AbortSignal.timeout(timeout)]) : AbortSignal.timeout(timeout),
      });
      if (!response.ok) {
        await response.body?.cancel();
        throw new SafeError(`SealedIn returned HTTP ${response.status}. ${body ? 'The call may have consumed credit. Do not retry automatically.' : 'Check service availability or local credentials.'}`);
      }
      const reader = response.body.getReader();
      const chunks = []; let length = 0;
      try {
        for (;;) {
          const {value, done} = await reader.read(); if (done) break;
          length += value.byteLength;
          if (length > 2 * 1024 * 1024) throw new SafeError('Response exceeds the 2 MiB limit. A submitted inference request may still be charged.');
          chunks.push(value);
        }
      } finally { await reader.cancel(); }
      const text = Buffer.concat(chunks).toString('utf8');
      if (!json) return text;
      try { return JSON.parse(text); } catch { throw new SafeError('SealedIn returned invalid JSON. A submitted inference request may still be charged.'); }
    } catch (error) {
      if (error instanceof SafeError) throw error;
      // Do not echo response bodies, network exceptions, headers or submitted content.
      throw new SafeError(`SealedIn request failed or timed out. ${body ? 'It may have consumed credit; do not retry automatically.' : 'Try again after checking connectivity.'}`);
    }
  }
  async catalog(signal) {
    const result = catalogSchema.safeParse(await this.request(`${API}/v1/catalog`, {signal}));
    if (!result.success) throw new SafeError('The live catalog has an unsupported format. No model or price was assumed.');
    return result.data;
  }
  async document(topic, signal) {
    if (!Object.hasOwn(DOCS, topic)) throw new SafeError('Unknown documentation topic.');
    return this.request(DOCS[topic], {json:false, signal});
  }
  async keyInfo(signal) {
    const value = await this.request(`${API}/key/info`, {authenticated:true, signal});
    const result = z.object({info:z.object({spend:price, max_budget:price.nullable()})}).safeParse(value);
    if (!result.success) throw new SafeError('The key balance response has an unsupported format.');
    const {spend, max_budget} = result.data.info;
    return {spend_usd:spend, max_budget_usd:max_budget, remaining_usd:max_budget === null ? null : Math.max(0, max_budget-spend)};
  }
  async accessibleModels(signal) {
    const result = z.object({data:z.array(z.object({id:z.string()}))}).safeParse(
      await this.request(`${API}/v1/models`, {authenticated:true, signal}));
    if (!result.success) throw new SafeError('The accessible model list has an unsupported format.');
    return result.data.data.map(m=>m.id);
  }
  async chat(body, timeout, signal) {
    const result = await this.request(`${API}/v1/chat/completions`, {authenticated:true, body, timeout, signal});
    const parsed = z.object({
      model:z.string(), choices:z.array(z.object({
        index:z.number().optional(), finish_reason:z.string().nullable(),
        message:z.object({role:z.string(), content:z.string().nullable(), reasoning_content:z.string().nullable().optional()}),
      })).min(1),
      usage:z.object({prompt_tokens:z.number().nonnegative(),completion_tokens:z.number().nonnegative(),total_tokens:z.number().nonnegative()}).optional(),
    }).safeParse(result);
    if (!parsed.success) throw new SafeError('Unexpected inference response. The call may have consumed credit; do not replay automatically.');
    return parsed.data;
  }
}
