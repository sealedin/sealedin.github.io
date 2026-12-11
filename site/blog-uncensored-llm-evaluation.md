> Beta. Some things may not work as described yet.

# How to evaluate an uncensored LLM API for chat, code and agents

Choosing an uncensored LLM API by a few impressive answers is unreliable. A small, repeatable evaluation is more useful: it shows where a model completes your tasks, where it refuses unnecessarily and where it confidently produces unusable output.

The goal is to select a model for a workload. It is not to maximize the number of prompts that receive any answer.

## Change the metric. Change the apparent winner.

Fictional candidates, 40 tasks each. These numbers illustrate scoring choices, not a SealedIn model benchmark.

Candidate A

**20 / 40**

Candidate B

**24 / 40**

On accepted results, B leads: 24 versus 20. A produced 30 answers, but 10 were incorrect. B produced 26 answers, with 2 incorrect.

## Build a task set from your product

Start with 30 to 50 representative examples if that fits your time and budget. This is a practical starting point, not a statistical guarantee. Include routine requests, difficult but valid requests and incomplete inputs that should lead to a clarification rather than an invented answer.

Remove real credentials and personal information before sending examples to a new service. Preserve the structure and difficulty of the task with synthetic data. Keep a record of the expected result or the rubric used to judge it.

For each candidate, record the exact model ID, date, system prompt, output limit and any sampling settings. If the catalog changes, these records help distinguish a model change from an application regression.

## Use different checks for different workloads

| Workload | Useful success check | Failure that an answer alone can hide |
| --- | --- | --- |
| Chat | Follows the brief, preserves relevant context and asks when information is missing | Confidently invents a fact or ignores a constraint |
| Code | Passes task-specific tests in an isolated environment | Returns plausible code that does not run |
| Extraction | Matches source fields and the expected schema | Produces valid JSON with incorrect values |
| Agents | Chooses the right tool with valid arguments and reaches the task goal | Calls an unnecessary tool or repeats an action |

Do not test an agent against live payment, publishing or destructive tools. Use a sandbox or mocked tools so you can examine proposed actions before giving a model real authority. This is especially important when changing models: equivalent text quality does not imply equivalent tool behavior.

## Score refusal separately from correctness

For each example, record whether the model refused, whether the task was completed and whether the result was correct. A refusal on an ordinary application task can be a usability failure. An incorrect answer can be a more expensive failure even if it sounds helpful.

Use a simple rubric your team can apply consistently. For a structured task, that might be pass or fail against expected fields. For creative work, score adherence to the brief and continuity separately. Review a sample manually rather than relying only on another model's score.

![Illustrative evaluation of 40 tasks: 24 accepted results, 8 incorrect answers and 8 refusals. Score correctness and refusals separately.](/assets/blog/eval-outcome-ledger.svg)

- **24 accepted**60% task success in this illustrative 40-task set.

- **8 incorrect answers**A response, but not a pass.

- **8 refusals**32 total responses: an 80% response rate.

FIG. 01**An answer is not the same as a pass**

Illustrative evaluation of 40 tasks: 24 accepted results, 8 incorrect answers and 8 refusals. Score correctness and refusals separately.

## Measure the cost of success

Calculate total evaluation spend divided by the number of accepted results. Include paid retries and follow-up corrections. This measure is more informative than input price alone when one model produces long answers or needs several attempts.

Also measure time to first useful output and time to task completion. For a streaming chat, early text may improve the experience. For an agent, an early sentence matters less than completing the correct sequence of steps. Keep these measurements separate.

Try the math / illustrative inputs

### What does one useful result cost?

Change the total evaluation spend and accepted result count. Include paid retries in spend. These are sample inputs, not SealedIn prices.

Total spend (USD)Accepted results

$0.40 per accepted result

Total spend ÷ accepted results. Calculated on your device.

## Add an operational test

On SealedIn, treat a client timeout as “result unknown,” not “execution cancelled.” The [drain proxy](https://github.com/sealedin/gateway/blob/945ae5f6ec9f8425b9b2c22e9c4a691b40363974/internal/drain/drain.go) reads the upstream reply to completion after the client leaves. Count the resulting spend in your evaluation before retrying.

Try a low credit balance, a malformed request and a deliberately short client timeout in a controlled environment. Verify that your app reports the problem rather than silently dropping the request or looping on retries. Test how your client reacts if a listed model is temporarily unavailable.

SealedIn's [API reference](/docs) documents `budget_exceeded`, rate limits and capacity errors. Use the [current catalog](/models) to choose candidate IDs, and review the [integration walkthrough](/blog-openai-compatible-api-router) for the initial request.

![Keep a fixed task set, record the model and prompt, run isolated evaluations, and review regressions before shipping a change.](/assets/blog/evaluation-loop.svg)

- **Fix the task set**Use representative synthetic inputs.

- **Record settings**Model, prompt and output limits.

- **Run and score**Success, refusal, latency and cost.

- **Review changes**Ship deliberately or roll back.

FIG. 02**Keep a small regression loop**

Keep a fixed task set, record the model and prompt, run isolated evaluations, and review regressions before shipping a change.

## Decide what to ship

Choose the candidate with the best combination of task success, acceptable failure behavior and total cost. If the uncensored variant helps only on one workflow, route that workflow explicitly rather than changing the whole application.

Keep a small regression set and rerun it when you change the model, prompt or client. Separately review privacy using the [private AI router checklist](/blog-private-ai-api-router). A benchmark can show useful behavior, but it cannot prove how a remote service handles data.
