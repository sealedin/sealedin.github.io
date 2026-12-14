> Beta. Some things may not work as described yet.

# Private AI API router: how to evaluate the full data path

A private AI API router should be evaluated by who can access a request at each stage, not by whether the website uses the word private. The path can include your application, a gateway, a model provider, logging systems and external tools. A privacy promise about one stage does not automatically cover the others.

For teams choosing an LLM API, the first step is to describe the data they will send and the access they need to prevent. That makes technical claims easier to test and policy questions easier to ask.

## Map where plaintext exists

For SealedIn, the payload is not opaque to the gateway. TLS terminates at the in-TD edge; the drain, LiteLLM and egress process plaintext before egress encrypts to the upstream instance. The two encryption legs protect different boundaries.

**The beta access exception**

The [gateway repository](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/README.md) documents an operator root login in the beta guest. Its holder can read prompts, customer keys and secrets inside the CVM. A valid TDX quote does not remove access deliberately granted within the guest. Accepting a guest-image measurement means accepting that image’s access policy.

| Party or component | What remains visible |
| --- | --- |
| Client and gateway services | Plaintext request and response; client logs and tools require their own controls. |
| Beta CVM root holder | Prompts, keys and secrets inside the guest. |
| Chutes relay | Encrypted payload, routing headers, size and timing. Compression can leak information through length. |
| Upstream inference environment | Plaintext needed to run inference; evidence does not establish model weights or output correctness. |

Source: [payload encryption](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/e2ee.go), [relay headers](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/egress/chutes/invoke.go) and the [trust model](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/README.md).

Draw the path from the user's input to the final response. Mark where TLS connections end, where requests are decrypted and whether copies can enter logs or traces. Include browser extensions, analytics, error reporting and agent tools in the application you operate.

HTTPS protects data in transit between its endpoints. It does not, by itself, prevent the service at an endpoint from reading the request. A claim about confidential inference therefore needs to explain the server-side boundary as well as transport encryption.

For SealedIn, the documented design places the gateway in Intel TDX and uses attested GPU instances upstream. The [trust page](/trust) explains the client-to-gateway check and the gateway-to-GPU check. It also names the current upstreams, Chutes and NEAR AI Cloud, and lists what the verification cannot establish.

## Separate policy from technical evidence

A retention policy describes what an operator commits to store or delete. Technical isolation describes mechanisms intended to restrict access. Remote attestation provides evidence about a measured environment under a particular trust model. These are complementary pieces of an assessment; none should be silently substituted for the others.

Ask for a clear account of debugging access, logs, retention and any exception to normal operation. When attestation is offered, ask how to verify it and whether the verification is tied to the connection carrying your request. Merely downloading an attestation document is not the same as validating it.

![The application is a separate trust boundary. SealedIn documents a TDX gateway and attested upstream instances. Your logs, tools and payment metadata require their own review.](/assets/blog/privacy-boundaries.svg)

- **Your application**Plaintext, logs and external tools.

- **Gateway trust domain**Plaintext inside TDX; documented beta root access remains.

- **Upstream environment**Evidence and key binding checked by the gateway; model identity is a separate assumption.

FIG. 01**Privacy has more than one boundary**

The application is a separate trust boundary. SealedIn documents a TDX gateway and attested upstream instances. Your logs, tools and payment metadata require their own review.

## Review metadata and payments too

Prompt privacy does not necessarily hide the existence of a request. Network operators can observe traffic timing and volume, and the hosting provider can see IP addresses. Billing also requires some record of credit and spending.

The operator can inspect spend and balance per key; the documented beta egress log also contains routing, timings and token counts. These records can be correlated. The hosting provider sees network metadata, and the beta root-access exception applies separately. The [privacy policy](/privacy) distinguishes website analytics from API traffic: the website uses X and Google tags; the API does not.

Payment privacy is a separate choice. Public-chain transactions remain public. SealedIn also distinguishes its USDC-on-Solana route from other-coin purchases, which use an operator-run service outside the enclave. Review [the payment-route explanation](/coins) before assuming every route has the same access properties.

## Keep privacy requirements intact across routes

If your application adds fallbacks, each fallback needs its own review. Sending a failed request to an ordinary endpoint can change who can read the prompt, even if the primary endpoint met your requirements. Make that decision explicit rather than hiding it inside retry logic.

The same applies to tools. A private model request can produce a tool call that sends data to a search service, issue tracker or code runner. Your application controls that onward disclosure. Minimize the input sent to each tool and keep secrets out of prompts whenever possible.

![USDC on Solana is bought inside the enclave. Other-coin purchases use an operator-run service outside the enclave whose keys the operator sees. Public-chain transactions remain public.](/assets/blog/payment-boundaries.svg)

- **USDC on Solana**Purchase and claim services inside the gateway TD.

- **Other coins**Operator-run purchase service outside it sees newly issued keys.

- **Public-chain transactions**Inference confidentiality does not make payments private.

FIG. 02**Payment routes have different boundaries**

USDC on Solana is bought inside the enclave. Other-coin purchases use an operator-run service outside the enclave whose keys the operator sees. Public-chain transactions remain public.

## A practical selection checklist

- Identify the data you will send and who must not be able to access it.

- Map plaintext access across the client, gateway, inference service and tools.

- Read retention and metadata policies alongside technical documentation.

- Validate attestation and connection binding where your requirements call for it.

- Test operational failures without allowing a silent downgrade of the data path.

Start with the [SealedIn trust model](/trust), then read [how attested inference verification works](/blog-attested-inference-verification). If you are mainly comparing model behavior, use the [uncensored LLM API guide](/blog-uncensored-llm-api): uncensored and private answer different questions.
