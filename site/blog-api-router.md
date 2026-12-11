> Beta. Some things may not work as described yet.

# What is an LLM API router? A developer's guide

An LLM API router gives an application one interface for calling multiple language models. Instead of wiring a separate integration for every model, you send a request to a shared endpoint and specify the model you want. That can simplify authentication, request formatting and billing. It does not automatically make every model interchangeable.

For developers building chat products, coding tools or agents, the useful question is not how many model names a router lists. It is whether the router preserves the behavior, cost controls and data boundaries your application needs.

## Visual walkthrough

SEALEDIN / EXPLORABLE FIELD NOTE One endpoint. Three deliberate routes. Choose a workload to follow its path. This illustrates a mapping in your application, not automatic model selection by SealedIn. Chat Code Extraction YOUR APP task + model ID ONE API explicit selection CHAT CODE EXTRACTION Chat: test continuity and instruction following before selecting a catalog model ID.

## Router, gateway and provider: what changes?

A model provider operates or exposes inference. A gateway sits between your application and an inference service. A router decides where a request goes. One product can perform all three roles, but the terms alone do not describe its features.

Some routers accept an exact model ID. Others offer automatic model selection, provider fallbacks or policies based on price and latency. Treat each as a separate capability to verify. A shared endpoint is not evidence that automatic failover is available.

SealedIn provides one OpenAI- and Anthropic-compatible endpoint for its listed models. You select an exact model ID from the catalog. Its distinguishing design is an Intel TDX gateway that checks upstream attestation, described on the [trust page](/trust). Do not assume that features offered by another router are available here just because both use a compatible API.

### Diagram: One client, explicit model choices

The application calls one router and supplies an exact model ID. Task mappings live in your application, not an assumed automatic router policy.

![One client, explicit model choices](/assets/blog/routing-topology.svg)

## When a router is useful

A router is useful when your product needs to compare models without maintaining several unrelated client implementations. For example, a support tool might evaluate a small model for classification and a larger model for drafting. A coding agent might need different model settings for short edits and long explanations.

Keep these choices explicit during your first evaluation. Changing the endpoint, model and prompt at the same time makes it difficult to identify why output quality changed. A practical starting point is one client, two candidate models and a fixed set of representative tasks.

A direct provider integration can still be the better fit when you depend on a provider-specific capability that the router does not expose. Compatibility with a chat format does not imply support for every API from the original provider.

## Five checks before connecting production traffic

1. **Request compatibility.** Test the exact fields your application sends, including streaming, system instructions, tool definitions and output limits. Check unsupported fields instead of assuming they are forwarded.
2. **Model identity.** Store the complete catalog ID in configuration. A friendly model name can hide a different variant or deployment.
3. **Failure behavior.** Establish what happens on capacity errors, timeouts and insufficient credit. Do not retry every failure indiscriminately.
4. **Total cost.** Compare successful task cost, including output tokens, retries and long prompts. The lowest input-token rate need not produce the lowest bill.
5. **Data path.** Identify where requests are decrypted and whether logs, upstream providers or third-party tools can receive their contents.

## A simple routing plan

Start with a fixed mapping between an application task and a tested model ID. Keep the mapping outside the prompt so it can be reviewed and changed without rewriting the task instructions. Set output limits and a spend budget, then measure completion quality alongside latency and cost.

If you later add a fallback in your own application, test it as a new route. A different model may produce a different schema or interpret a tool call differently. A fallback also introduces a data destination that belongs in your privacy review. It should not silently weaken a requirement that the primary route satisfied.

### Diagram: A deliberate retry policy

Classify the failure first. Authentication and malformed input require a fix; rate limits call for backoff; uncertain completion requires checking duplicate work.

![A deliberate retry policy](/assets/blog/retry-decision.svg)

## Connecting to SealedIn

Use `https://api.sealedin.ai/v1` as the base URL for an OpenAI-compatible client. The chat route is `/v1/chat/completions`; the Anthropic-format route is `/v1/messages`. Read the [API reference](/docs) for authentication and current limits, and use the [model catalog](/models) for exact IDs.

The next step is a small integration test, not a production migration. Follow [the OpenAI-compatible router walkthrough](/blog-openai-compatible-api-router), then compare models using your own workload. Keep API keys on your server or in your local client's secret store, never in public browser code.

## Put the route to work

Choose a model, read the API reference and test your workload with a small credit budget. [Get your API key](/#buy).

## Keep reading

- [Connect an OpenAI-compatible API router](/blog-openai-compatible-api-router)
- [Uncensored LLM API: what it means and how to choose one](/blog-uncensored-llm-api)

[All field notes](/blog)
