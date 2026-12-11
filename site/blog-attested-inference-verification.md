> Beta. Some things may not work as described yet.

# Attested LLM inference: what to verify before sending a prompt

Remote attestation can provide evidence about the environment running a service. For a private AI API router, the useful question is how that evidence is connected to the software you expect and to the network connection receiving your request.

An attestation endpoint is not a privacy guarantee on its own. You need to understand the measurements, the identity being bound and the limitations of the verification procedure.

## Visual walkthrough

SEALEDIN / EXPLORABLE FIELD NOTE Make the send decision fail closed. A local logic demonstration, not an attestation verifier. Mark the required checks as passed, then test the decision. Required checks in this simplified example Signature and freshness validated Measurement and key binding match the accepted build TLS endorsement matches the actual connection HOLD CHECK EVIDENCE Test send decision HOLD: all three checks must pass. Real verification also requires the current documented procedure and hardware trust assumptions.

## The two checks in SealedIn's design

SealedIn documents two stages: your client checks the gateway, and the gateway checks the upstream GPU instances. The gateway runs in an Intel TDX environment. The upstream checks run inside that measured gateway code.

This division matters because a client can otherwise verify one component while sending its prompt through another. The [trust documentation](/trust) explains how the gateway's key, its measured environment and its TLS certificate are connected.

## First, obtain the evidence

The public API exposes the gateway's TDX quote and TLS endorsement without requiring an API key:

```bash
curl --fail-with-body https://api.sealedin.ai/v1/quote
curl --fail-with-body https://api.sealedin.ai/v1/tls
```

The quote response includes a quote, the enclave public key and a boot event log. The TLS response includes a certificate public-key hash, expiry information, the enclave public key and a signature. The [API reference](/docs) describes these fields.

These commands only retrieve data. They do not validate Intel signatures, measurements, key binding, freshness or the certificate of your live connection. Do not present a successful HTTP response as a completed attestation check.

## Then, validate identity and connection binding

Follow the verification procedure in the [open gateway repository](https://github.com/sealedin/gateway) and compare the reported measurement with the build you intend to trust. Verification should establish the relationship between the hardware evidence, the enclave key and the expected code.

The gateway's TLS endorsement binds its key to a certificate public-key hash. Compare that with the certificate on the actual connection you use. SealedIn's documentation instructs clients not to send a prompt or payment if that comparison fails. A separate connection that happens to return plausible evidence is not sufficient.

A regular OpenAI-compatible client may establish ordinary HTTPS without performing this additional process. Compatibility with a request format does not mean a client automatically verifies hardware attestation. Decide which checks your integration requires and implement them deliberately.

### Diagram: Connect the evidence to the live request

Validate the quote, expected measurement and enclave key. Verify the TLS endorsement and compare its certificate hash with the actual connection. Fetching evidence alone does not complete the check.

![Connect the evidence to the live request](/assets/blog/attestation-binding.svg)

## Understand what the gateway checks upstream

According to SealedIn's published design, the gateway checks CPU attestation, GPU attestation and key binding before using an upstream instance, rechecks every 15 minutes and encrypts requests to that instance. These operations are part of the gateway behavior that a client is evaluating.

That still has a stated limit: the upstream check cannot prove which model weights ran or what the upstream did with a prompt. Hardware evidence should not be described as proof of output correctness or proof that a particular model generated an answer.

## Know what remains outside the proof

The trust model relies on the hardware and its vendors. SealedIn lists physical attacks, side channels and hardware-vendor compromise as outside its scope. Your own device, application logs and external tools also need their own controls.

Attestation does not make a public-chain payment private, and it does not remove website analytics. These are separate parts of the service described in the [privacy policy](/privacy). Keep the boundaries visible when explaining the system to your own users.

### Diagram: What evidence can and cannot establish

Attestation supports checks of measured environments and key binding under a hardware trust model. It does not prove which model weights ran, output correctness, or the safety of external tools.

![What evidence can and cannot establish](/assets/blog/attestation-scope.svg)

## Turn verification into an operating procedure

Record which build and verification procedure you accept. Define what your client does when evidence is unavailable, expired or inconsistent. If verification is required by your application, fail closed rather than silently sending the request through an unverified route.

Review changes to the gateway and upstream design before accepting a new configuration. SealedIn is in beta, so treat published claims as things to inspect and test, not a substitute for your own requirements. For the broader provider assessment, return to the [private AI API router checklist](/blog-private-ai-api-router).

## Put the route to work

Choose a model, read the API reference and test your workload with a small credit budget. [Get your API key](/#buy).

## Keep reading

- [Private AI API router: evaluate the full data path](/blog-private-ai-api-router)
- [What is an LLM API router? A developer’s guide](/blog-api-router)

[All field notes](/blog)
