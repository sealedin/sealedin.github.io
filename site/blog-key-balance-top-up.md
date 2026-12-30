> Beta. Some things may not work as described yet.

# Same key. More credit.

30 December 2026 · Release notes · Gateway v0.1.17

Check your balance. Top up the key you already use. Keep your client configured as it is.

An API key should be easy to keep using after you buy it. With [Gateway v0.1.17](https://github.com/sealedin/gateway/releases/tag/v0.1.17), released on 29 December, each SealedIn key has a page for checking its balance and adding credit to that same key. No account. No replacement key to copy into your tools.

The useful change is what happens after issuance: you have a place to return to, and a request refused for insufficient credit now points you there.

## A page for the key you already have

Your key page shows the remaining balance and lets you add credit. Keep its link alongside your client configuration so you can return to it when needed. The API key stays where you already use it.

The address has this form:

```text
https://sealedin.ai/key#<SHA-256 of your key, lowercase hex>
```

The part after `#` is a hash of the key, not the key itself. The page does not ask you to paste your API key. New purchases show the page link alongside the issued key; API replies that return a key from buying, recovering or claiming it now include `key_page` too.

**Already have a key, but no saved page link?** When a request is refused for insufficient credit, its error includes the link in `error.top_up_url`. For developers, the page token is the SHA-256 of the existing key, written as lowercase hex; compute it locally, keeping the key out of online hash tools. This works with an already issued key, without buying a replacement.

## Check. Top up. Keep building.

1. **Open your saved key-page link.** Check the balance before starting the next run.
2. **Choose a coin and an amount.** Follow the payment instructions and the minimum shown for that coin. Pay each payment address once.
3. **Keep using the same key once credit arrives.** There is no new credential to distribute and no client setting to change.

The browser top-up uses our payment service outside the enclave and passes through PayGate.to. It sends the key's hash to the payment service, not the API key. Payments below the displayed coin minimum are lost. Credits do not expire and cannot be refunded, withdrawn or transferred. The [key-page reference](/key.md) describes the flow and the separate in-enclave top-up route for agents with a Solana wallet.

## A useful next step when credit is too low

A refused request still returns HTTP `422`. In v0.1.17, insufficient-credit errors use `error.type: budget_exceeded` consistently across routes. The message explains the shortage and names the key page; `error.top_up_url` supplies the link on its own.

For an app or agent, that means a clear next action: show the top-up link, let the user add credit, then resume when the balance is sufficient. Use the structured error fields rather than matching the wording of the message. How a particular client displays the message depends on that client; the release does not add a top-up button to every tool automatically.

Balance reads can also use `GET /v1/balance?token=<hash>`, with no API key required. The response contains `max_budget_usd`, `spend_usd` and `remaining_usd`, and does not name the key's alias. The endpoint has a shared read limit, so avoid polling it for every inference request. See the [API reference](/docs) for the endpoint details.

## The link is not the key

Anyone who holds the page link can see that key's balance and add credit. The link does not let them spend the credit or learn the API key. Share it only when you intend to share balance visibility.

The fragment after `#` is not sent to the server hosting the web page. The page sends the hash to the enclave to read the balance and to the payment service when you top up. A link can still be copied or saved, so keep the distinction clear: the API key authorizes requests; the page link exposes the balance.

## Elsewhere in the latest releases

The preceding releases focused on restoring model availability. [v0.1.14](https://github.com/sealedin/gateway/releases/tag/v0.1.14) completed support for the newer Chutes guest images introduced in v0.1.13, and the Gemma 4 31B Heretic model answered in post-deploy checks. v0.1.13 alone had not restored those instances. [v0.1.16](https://github.com/sealedin/gateway/releases/tag/v0.1.16) restored responses from NEAR AI's GLM 5.3 Flash after v0.1.15 fixed its attestation admission but upstream requests still failed. These are release-time observations, not a promise of uninterrupted availability.

v0.1.17 also aligned four Chutes prices with the upstream list: GLM 5.3 Flash Uncensored, Ergo and Qwen4 35B A3B increased; Gemma 4 31B Turbo decreased. No models were added or removed, and markup remains zero. Check the [current model catalog](/models) for prices before your next run; the [full release notes](https://github.com/sealedin/gateway/releases/tag/v0.1.17) record the before-and-after figures.

For everyday use, the headline is simpler: save the page link, check what is left, and add credit to the key already in your client.

[Read the key-page reference](/key.md) · [API reference](/docs) · [All release notes](/blog#releases)
