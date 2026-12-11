> Beta. Some things may not work as described yet.

# Private AI API router: how to evaluate the full data path

A private AI API router should be evaluated by who can access a request at each stage, not by whether the website uses the word private. The path can include your application, a gateway, a model provider, logging systems and external tools. A privacy promise about one stage does not automatically cover the others.

For teams choosing an LLM API, the first step is to describe the data they will send and the access they need to prevent. That makes technical claims easier to test and policy questions easier to ask.

## Visual walkthrough

SEALEDIN / EXPLORABLE FIELD NOTE A private route can still have exposed edges. Switch on common application-side copies to see which boundaries need their own controls. This is a conceptual data-flow map. Application logs contain prompts Agent sends input to an external tool YOUR APPLICATION DOCUMENTED INFERENCE PATH TDX gateway → Attested upstream APPLICATION LOGS No prompt copy selected EXTERNAL TOOL No onward disclosure selected The application, gateway and upstream each need review. The highlighted inference boundary does not include your logs or tools.

## Map where plaintext exists

Draw the path from the user's input to the final response. Mark where TLS connections end, where requests are decrypted and whether copies can enter logs or traces. Include browser extensions, analytics, error reporting and agent tools in the application you operate.

HTTPS protects data in transit between its endpoints. It does not, by itself, prevent the service at an endpoint from reading the request. A claim about confidential inference therefore needs to explain the server-side boundary as well as transport encryption.

For SealedIn, the documented design places the gateway in Intel TDX and uses attested GPU instances upstream. The [trust page](/trust) explains the client-to-gateway check and the gateway-to-GPU check. It also names Chutes as the current upstream and lists what the verification cannot establish.

## Separate policy from technical evidence

A retention policy describes what an operator commits to store or delete. Technical isolation describes mechanisms intended to restrict access. Remote attestation provides evidence about a measured environment under a particular trust model. These are complementary pieces of an assessment; none should be silently substituted for the others.

Ask for a clear account of debugging access, logs, retention and any exception to normal operation. When attestation is offered, ask how to verify it and whether the verification is tied to the connection carrying your request. Merely downloading an attestation document is not the same as validating it.

### Diagram: Privacy has more than one boundary

The application is a separate trust boundary. SealedIn documents a TDX gateway and attested upstream instances. Your logs, tools and payment metadata require their own review.

![Privacy has more than one boundary](/assets/blog/privacy-boundaries.svg)

## Review metadata and payments too

Prompt privacy does not necessarily hide the existence of a request. Network operators can observe traffic timing and volume, and the hosting provider can see IP addresses. Billing also requires some record of credit and spending.

SealedIn's current documentation says the operator sees spend and balance per key and that its hosting provider sees IP addresses and the size and timing of encrypted traffic. Its [privacy page](/privacy) distinguishes website analytics from API traffic: the website uses X and Google tags; the API does not.

Payment privacy is a separate choice. Public-chain transactions remain public. SealedIn also distinguishes its USDC-on-Solana route from other-coin purchases, which use an operator-run service outside the enclave. Review [the payment-route explanation](/coins) before assuming every route has the same access properties.

## Keep privacy requirements intact across routes

If your application adds fallbacks, each fallback needs its own review. Sending a failed request to an ordinary endpoint can change who can read the prompt, even if the primary endpoint met your requirements. Make that decision explicit rather than hiding it inside retry logic.

The same applies to tools. A private model request can produce a tool call that sends data to a search service, issue tracker or code runner. Your application controls that onward disclosure. Minimize the input sent to each tool and keep secrets out of prompts whenever possible.

### Diagram: Payment routes have different boundaries

USDC on Solana is bought inside the enclave. Other-coin purchases use an operator-run service outside the enclave whose keys the operator sees. Public-chain transactions remain public.

![Payment routes have different boundaries](/assets/blog/payment-boundaries.svg)

## A practical selection checklist

1. Identify the data you will send and who must not be able to access it.
2. Map plaintext access across the client, gateway, inference service and tools.
3. Read retention and metadata policies alongside technical documentation.
4. Validate attestation and connection binding where your requirements call for it.
5. Test operational failures without allowing a silent downgrade of the data path.

Start with the [SealedIn trust model](/trust), then read [how attested inference verification works](/blog-attested-inference-verification). If you are mainly comparing model behavior, use the [uncensored LLM API guide](/blog-uncensored-llm-api): uncensored and private answer different questions.

## Put the route to work

Choose a model, read the API reference and test your workload with a small credit budget. [Get your API key](/#buy).

## Keep reading

- [Attested inference: what to verify before sending a prompt](/blog-attested-inference-verification)
- [What is an LLM API router? A developer’s guide](/blog-api-router)

[All field notes](/blog)
