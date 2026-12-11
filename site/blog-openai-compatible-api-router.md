> Beta. Some things may not work as described yet.

# Connect an OpenAI-compatible API router without rewriting your app

An OpenAI-compatible API router can let you reuse the chat request format your application already understands. The usual integration changes are the base URL, API key and model ID. The important work comes afterward: checking that the new model and endpoint handle your actual requests correctly.

This walkthrough uses SealedIn's documented Chat Completions endpoint. It does not require the OpenAI SDK and does not assume that unrelated OpenAI endpoints are supported.

## Start with the endpoint and catalog

The API host is `https://api.sealedin.ai`. OpenAI-compatible clients normally expect `https://api.sealedin.ai/v1` as their base URL, while the full chat URL ends in `/v1/chat/completions`. Check how your client joins paths so you do not accidentally produce `/v1/v1/chat/completions`.

Read the current catalog before choosing a model:

```
curl --fail-with-body https://api.sealedin.ai/v1/catalog
```

This endpoint does not require a key. The catalog contains model IDs and input and output prices. It is signed by the enclave key; downloading it with curl alone does not verify that signature or the enclave. Verification is a separate step described in the [trust documentation](/trust).

![The client sends one authenticated request. The server returns multiple incremental events followed by a completion marker. Collect the deltas rather than treating each event as a complete answer.](/assets/blog/stream-sequence.svg)

- **Request**Client sends one authenticated request.

- **Content deltas**Append incremental text as events arrive.

- **Completion**Handle the end marker and surface stream failures.

FIG. 01**A streaming request is a conversation**

The client sends one authenticated request. The server returns multiple incremental events followed by a completion marker. Collect the deltas rather than treating each event as a complete answer.

## Send one small streaming request

Load your purchased key into `SEALEDIN_KEY` using your normal secret-management process. The example uses a model ID listed in SealedIn's model documentation at publication. Confirm that it is still available in the catalog before running the request.

```
curl --fail-with-body -N \
https://api.sealedin.ai/v1/chat/completions \
-H "Authorization: Bearer $SEALEDIN_KEY" \
-H "Content-Type: application/json" \
-d '{
"model": "chutes/orcarouter/Qwen3.8-27B-Uncensored-TEE",
"stream": true,
"max_tokens": 256,
"messages": [
{"role": "user", "content": "Explain an API router in three sentences."}
]
}'
```

A streaming response is a sequence of server-sent events, not one JSON document. Your application must collect incremental content, handle the end of the stream and surface failures. Test with a short output before adding a long conversation or tools.

Never put the real key in a URL, source repository, shared screenshot or frontend bundle. A public web app should call your backend, which holds the provider credential and enforces your own user limits.

## Check the features your application uses

Compatibility is a starting point for testing, not a guarantee of identical behavior. Test system instructions, multi-turn messages and output limits separately. If your application uses tool calls or structured output, validate those features on the exact model and client combination you plan to ship.

SealedIn documents that fields outside the OpenAI chat format are removed and `n` above 1 is refused. The current guide also advises allowing up to ten minutes per call because a model can take time before producing its first chunk. Choose client timeouts deliberately and review the [current limits](/docs) before changing them globally.

## Handle errors without multiplying charges

SealedIn’s [request guard](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/gateway/request_guard.py) reserves a conservative worst-case cost against a key’s remaining budget, including running requests. A low balance can therefore refuse a request whose final answer would have been cheap. Set an explicit output limit rather than assuming the service can know the final token count at admission.

The [drain proxy](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/drain/drain.go) keeps reading a response after the end client disconnects so billing can complete. Closing a stream or hitting a client timeout does not cancel the underlying work or its cost.

A `401` is an authentication problem, not an instruction to retry. A `400` with `budget_exceeded` means the key cannot cover the request's worst case; reduce the output limit or prompt size, or add credit. A `429` calls for checking `Retry-After` and reducing concurrency. A `503` can mean unavailable capacity or no verified upstream instance.

A client-side timeout does not prove that the server stopped working. Blindly retrying can produce duplicate work or charges. For agents that call external tools, separately protect those tools against duplicate actions.

![Configure the base URL, keep the API key on your backend, and copy an exact model ID from the catalog. Test streaming and unsupported fields before migration.](/assets/blog/client-config.svg)

- **Base URL**https://api.sealedin.ai/v1

- **API key**Keep the credential in a server or local secret store.

- **Model ID**Copy the exact identifier from /v1/catalog.

FIG. 02**Three settings to change**

Configure the base URL, keep the API key on your backend, and copy an exact model ID from the catalog. Test streaming and unsupported fields before migration.

## Validate a migration before switching users

The curl example above uses ordinary HTTPS. It does not validate TDX measurements, verify the TLS endorsement or pin the endorsed key. If those checks are part of your requirements, implement them in the transport before sending sensitive content. Read [how evidence is bound to the actual connection](/blog-attested-inference-verification#bind-the-connection).

Use a fixed set of real application tasks with secrets removed. Compare whether outputs are usable, whether tools complete correctly, and how much each successful task costs. Keep a rollback configuration for the previous endpoint while the new route is being evaluated.

SealedIn also documents an Anthropic-format endpoint and client settings for [Claude Code and Cursor](/claude-code). For the architectural decisions behind a shared endpoint, read [what an LLM API router does](/blog-api-router). For choosing an uncensored variant, use the [evaluation checklist](/blog-uncensored-llm-evaluation).
