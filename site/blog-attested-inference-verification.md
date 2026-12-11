> Beta. Some things may not work as described yet.

# Attestation is not the connection

A valid TDX quote can come from the right machine while your HTTPS request goes somewhere else. Attestation identifies a measured environment. It takes another binding to establish that the connection receiving your prompt ends there.

SealedIn has two distinct verification boundaries: a client can verify the gateway, and the gateway’s egress verifies the upstream inference instance. They use different keys, different evidence and different failure paths. Following those bindings is more useful than treating “attested inference” as one green check.

**Scope of this walkthrough**

This is a source review of gateway revision [945ae5f](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974), inspected on 11 December 2026, not a certification of the live deployment. The documented beta guest permits operator root access to prompts, customer keys and secrets inside the CVM. Attestation does not remove that access. [Read the remaining trust assumptions.](#limits)

## Two verifiers, two different promises

The public HTTPS endpoint terminates at Caddy inside the gateway’s Intel TDX trust domain. Inference travels through a drain proxy and LiteLLM before reaching the attested egress. The identity service runs alongside them and publishes a TDX quote and a TLS endorsement. These are separate services inside one gateway boundary, not a chain of independent enclaves.

### Your client → gateway

**Explicit client responsibility.** Validate the gateway’s evidence, compare measurements with values you trust, verify the TLS endorsement, and enforce the endorsed key on the connection carrying the request. Changing an OpenAI client’s base URL does none of this automatically.

### Gateway → inference instance

**Implemented in the egress.** Check CPU and GPU evidence, match the measured policy, bind the instance’s encryption key, and select only an eligible target before encrypting and sending the upstream request.

The second check is useful only if you trust the gateway code doing it. The first check is useful only if your accepted workload and guest image have an acceptable access policy. A valid measurement can faithfully identify software whose privileges you do not want to accept.

Implementation: [edge routing](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/edge/Caddyfile), [measured service topology](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/docker-compose.phala.yml), [upstream invocation](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/invoke.go).

## What the gateway quote actually binds

At startup, the identity service generates an Ed25519 key. Its public half occupies the second half of the TDX quote’s 64-byte `REPORT_DATA`. The first half is a caller-supplied `block_id`. The version-2 layout is deliberately simple:

03264 bytes

**block_id**32-byte caller challenge

**Ed25519 public key**32-byte gateway identity

Gateway REPORT_DATA v2. The quote binds these bytes to the reported environment; it does not bind a TLS connection by itself.

The public response includes `quote`, `pubkey`, `block_id`, `report_data_version` and `event_log`. This command retrieves a challenged quote without sending an API key or a prompt:

```bash
challenge=$(openssl rand -hex 32)
curl --fail-with-body --get \
--data-urlencode "block_id=$challenge" \
https://api.sealedin.ai/v1/quote
```

**Retrieval is not verification.** Verify the signature and TCB, the expected measurements, and the challenge and public key inside the signed quote. Comparing only the adjacent JSON fields is insufficient. Without `block_id`, this endpoint returns the zero-challenge startup quote, which is replayable by design.

Measurements also need interpretation. The repository’s verifier compares MRTD and RTMR0–2 with guest-image pins, rejects the TDX DEBUG attribute, recomputes RTMR3 event digests, replays the event log, and checks its authenticated `compose-hash` and `app-id`. The compose pins service images and their policies. Expected values must come from a release and provenance you independently accept, not from whatever endpoint you are trying to assess.

**A detail worth noticing in the verifier**

[verify-gateway.sh](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/scripts/verify-gateway.sh) uses a fixed `a1…a1` challenge to probe the fresh-quote API and sends the startup quote to Phala’s verification service. That probe is not an unpredictable freshness challenge with independent verification of its returned quote. A freshness-sensitive client must perform those checks itself. The [guest-image pins](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/attestation/README.md) also document trust-on-first-use capture; reproducible measurement provenance is a separate task.

Implementation: [reportDataFor and identity creation](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/enclave/identity.go), [quote API](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/enclave/server.go). Background: [Intel’s explanation of TDX and runtime measurements](https://www.intel.com/content/www/us/en/developer/articles/community/runtime-integrity-measure-and-attest-trust-domain.html).

## The missing link is the TLS key

Imagine an intermediary that presents a valid WebPKI certificate for the API hostname and relays a genuine quote from the gateway. The quote is still genuine, but the intermediary terminates your TLS connection. Without a connection binding, it can read the prompt before forwarding it.

`GET /v1/tls` closes this gap for a verifying client. The identity service observes the certificate presented by `edge:443` on the measured internal network and signs the following message with the quote-bound Ed25519 key:

```
ASCII("sealedin-tls-endorsement-v1")
|| 0x00
|| SHA256(leaf_certificate.SubjectPublicKeyInfo)  // 32 bytes
|| uint64_be(not_after_unix_seconds)             // 8 bytes
```

- 01**Accepted environment**

Verified quote + expected guest and workload measurements

- 02**Gateway identity**

Ed25519 key in the quote signs the TLS endorsement

- 03**Your connection**

The peer’s SPKI hash must match the signed value

Three linked checks. A valid quote and a valid HTTPS certificate are not enough if they are unrelated.

The hash is of **SubjectPublicKeyInfo**, not the whole certificate. Verify the endorsement signature under the already accepted enclave key, retain normal certificate and hostname validation, and pin the endorsed SPKI on the actual request connection. A separate diagnostic connection does not configure your SDK’s transport.

The expiry field is not a promise that the key remains current until that date. Certificate renewal can rotate it earlier. A mismatch should stop that connection; obtain and verify new evidence before deliberately accepting a new pin. Do not recover from a pin failure by silently falling back to ordinary HTTPS.

Implementation: [exact endorsement preimage](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/enclave/endorse.go). The [operator key-issuance script](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/scripts/issue-key.sh) demonstrates consuming a verified SPKI with curl’s `--pinnedpubkey`; it is not an automatic feature of general-purpose clients.

## No verified instance. No upstream prompt.

Once a request has reached the gateway, the prompt is already available in plaintext to its services. Credential handling, model scope and budget admission are separate from attestation. The egress then resolves the requested model and calls `Attester.Take` to obtain an eligible instance and a single-use invocation nonce. Only a successful return reaches `EncryptRequest` and `send`.

Upstream admission inside the gateway

### Eligible target

Evidence passes policy, key binding and expiry checks, or an eligible cached verification is available. The egress encrypts to that instance, sends the payload and decrypts the reply.

### No eligible target

Here, the candidate’s E2EE-key binding fails and no other eligible instance remains. The egress returns an error before encrypting or sending the upstream request; it maps this condition to HTTP 503.

Illustrated execution, not a live verifier. The animation shows an uncached verification path after gateway authorization. The prompt has already entered the gateway. Evidence retrieval is not an inference request; payment behavior is not represented.

A failed candidate is excluded, not necessarily a failure of the whole request: another eligible instance may exist. If none remains, `ErrNoAttestedInstance` is mapped to HTTP 503 at the egress boundary. No encrypted inference payload is sent upstream on that branch. This says nothing about a refund, and it does not mean the gateway never received the prompt.

```go
target, err := p.attester.Take(ctx, chuteID)
if err != nil {
return nil, err
}
blob, session, err := EncryptRequest(target.Pubkey, body)
if err != nil {
return nil, err
}
resp, err := p.send(ctx, target, path, stream, blob, call)
```

The excerpt omits timing bookkeeping and subsequent reply handling; it preserves the admission-before-encryption-before-send order in [Provider.Invoke](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/invoke.go). Authorization is not a proof of infrastructure integrity, and infrastructure integrity is not authorization to spend a key’s credit.

## Inside the upstream evidence check

The egress asks Chutes for evidence using a new random nonce. It verifies the RSA signature over `attested_body`, checks that the signed nonce matches its request, and ensures the quote and GPU evidence it will inspect are exactly the copies covered by that signature. It then verifies the TDX quote against Intel collateral and the measured upstream policy.

This upstream quote uses a *different* REPORT_DATA layout from the gateway’s quote:

03264 bytes

**SHA256(nonceHex + pubkeyB64)**Challenge bound to the instance’s E2EE key

**SHA256(certificate SPKI)**Key that signed the evidence body

Chutes evidence as checked by SealedIn. The first hash consumes concatenated encoded strings: the hex nonce followed by the base64 public key.

These bindings prevent accepting genuine evidence for one key while encrypting to an unrelated key. The same first-half digest becomes the expected nonce for GPU evidence. Every reported GPU must pass local evidence checks and the configured GPU policy; the egress also verifies NVIDIA’s remote attestation verdict, including signature, issuer, validity window, nonce and per-GPU results.

Successful verification is cached. An instance remains eligible only while its E2EE key is unchanged, its NVIDIA verdict has not expired, and its verification age is less than the policy’s **15-minute interval**. Selection checks those conditions; this is not a claim that a new quote is fetched for every token or that a background timer always re-attests every machine.

Implementation: [evidence and key binding](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/evidence.go), [cache eligibility](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/attester.go), [DCAP and measurement policy](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/teeverify/tdx/tdx.go), [NRAS verdict checks](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/teeverify/nvidia/nras.go). Background: [NVIDIA attestation documentation](https://docs.nvidia.com/attestation/attestation-client-tools-sdk/latest/gpu_and_switch_attestation.html).

## Where the prompt is plaintext

The encryption boundary is gateway-to-instance, not a single client-to-GPU tunnel opaque to SealedIn. The gateway must read the request to normalize it, enforce limits and construct the upstream payload.

- **Client → Caddy**

HTTPS carries the request to the edge inside the gateway TD. A verifying client additionally pins the endorsed server key.

- **Inside the gateway TD**

The edge, drain, LiteLLM and egress handle plaintext. LiteLLM and Postgres have no outbound internet route in the measured compose; egress is the inference exit.

- **Egress → Chutes relay → selected instance**

The egress adds an ephemeral response public key, compresses the payload and encrypts it to the verified instance using ML-KEM-768, HKDF-SHA256 and ChaCha20-Poly1305. The relay sees ciphertext and routing headers, including chute and instance IDs.

- **Instance → gateway → client**

The upstream environment opens the payload for inference. The egress decrypts the reply or authenticated stream frames; the response passes back through LiteLLM and the drain to the client over TLS.

The relay can still observe size and timing. Compression before encryption can expose information through ciphertext length. Stream frames have authentication but no sequence numbers: the implementation detects repeated nonces and rejects an unencrypted completion marker, yet cannot fully detect dropped or reordered middle frames. Frame authentication is not a proof of a complete, correctly ordered transcript.

There is another operational consequence: the drain keeps reading an upstream reply after the end client disconnects so LiteLLM can complete billing. Closing your client’s stream is not a reliable way to stop inference or its cost.

Implementation: [payload encryption](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/e2ee.go), [routing headers and stream checks](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/invoke.go), [disconnect behavior](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/drain/drain.go).

## What this proof deliberately does not promise

It does not exclude guest administrators.

The repository documents a beta development guest with operator root login. That holder can read prompts, customer keys and secrets in the CVM. Rejecting the TDX DEBUG bit does not reject guest OS root access; those are different properties.

It does not identify the model weights.

The upstream evidence does not bind a chute ID, container image digest or model weights into the proof the egress checks. Model identity still depends on Chutes’ catalog and admission process. Nor does attestation establish the correctness of a model’s answer.

It does not hide every observable.

Network metadata remains visible. Spend records exist in Postgres, and the documented beta egress call log records routing, timings and token counts. Those metadata can be correlated even though the call log omits prompt content.

It does not merge payment and inference trust.

USDC-on-Solana purchase and claim services run in the gateway TD. Other-coin purchases and bonus issuance use operator services outside it, which see newly issued keys. Public-chain payments remain public. Per-request budget admission and upstream verification are separate decisions.

It does not remove the root of trust.

Hardware vendors, verification collateral, accepted measurements, guest software and upstream admission remain assumptions. Your device, logs and external tools are outside the inference proof. Physical attacks, side channels and hardware-vendor compromise are outside SealedIn’s stated threat model.

Sources: [gateway trust model and beta exceptions](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/README.md), [other-coin issuance](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/docs/coinpay.md), [Solana Pay claim flow](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/docs/solana-pay.md), [privacy policy](/privacy).

## Make verification part of the transport

Record the release, measurement provenance and access policy you accept. Verify the quote and its bindings, then enforce the endorsed SPKI where your client opens its request connection. Handle evidence expiry and key rotation explicitly. If a required check fails, stop at that boundary rather than silently changing the trust policy.

For the gateway’s upstream path, that ordering is visible in code: obtain an eligible target first, then encrypt, then send. For your own client, it remains integration work. The valuable question is not “did an attestation check pass?” but “which evidence authorized this key, and did that key protect this request?”

Continue with the [full data-path review](/blog-private-ai-api-router) or the [API integration guide](/blog-openai-compatible-api-router). The [API reference](/docs) describes current endpoints; the pinned source links above identify the implementation reviewed here.
