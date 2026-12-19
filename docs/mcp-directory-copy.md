# SealedIn MCP directory copy

Reviewed 2026-12-19 against the current gateway README, site privacy/trust documentation and MCP implementation.

## Short

Private AI without signup: uncensored models, abliterated routes, live prices and docs.

## Standard

SealedIn is a private AI router with no account, email or registration required. Access uncensored models and routes to abliterated models through OpenAI-compatible and Anthropic-compatible APIs, using a prepaid key for inference.

The inference gateway runs inside Intel TDX, terminates TLS inside the enclave and encrypts requests to CPU/GPU environments whose attestation it checks. The public catalog needs no key. Hardware, upstream deployment and documented beta access assumptions remain part of the trust model.

Remote MCP provides public model, pricing and documentation discovery without a key. The local npm client additionally supports balance lookup and explicitly enabled, bounded inference with a prepaid SealedIn key. The remote discovery endpoint never accepts keys or performs inference.

## Trust details

The gateway repository currently documents beta root access and diagnostic metadata logs. This is not a guarantee of zero operator access or zero metadata. The MCP adapter does not independently verify attestation, and the host assistant can retain tool inputs and results.

Sources: https://github.com/sealedin/gateway#sealedin-gateway and https://sealedin.ai/privacy. No account requirement applies to SealedIn API use, not to third-party MCP hosts. Do not equate abliterated route names with independently verified model weights.
