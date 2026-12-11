> Beta. Some things may not work as described yet.

# [SealedIn](/index.md) Privacy.

## The website

- This website uses X and Google ad tags. The API does not.

- The tags are the X conversion pixel, Google Analytics 4 and Google Ads. They see what any such tag sees: your IP address, your browser and the pages you open here.

- We send them page views, the start of a purchase and a completed purchase with its amount. Never the key, the code, a transaction signature or a payment reference.

- A content blocker stops all three. The site and the purchase work without them.

- The site is served by GitHub Pages, which sees your IP address as any web host does.

- The [follower bonus](/bonus.md) signs you in with X. We read your account id, its creation date, its follower count and whether you follow us, and keep only a hash of the id.

## The API

- No account, no email, no name.

- Your prompts and answers are opened only inside sealed hardware. We see spend and balance per key. [What is verified, and what is not](/trust.md)

- Payments are as public as their chain. A coin other than USDC on Solana goes through PayGate.to and a service we run outside the enclave, so we see a key bought that way: [read before you pay](/coins.md).
