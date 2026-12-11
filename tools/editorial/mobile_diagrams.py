"""Readable narrow-screen equivalents for the existing technical SVG figures."""
DIAGRAMS={
'routing-topology': [('Application','Choose a task and exact model ID.'),('Shared API','One client interface.'),('Selected model','Compare behavior using the same workload.')],
'retry-decision': [('401 / malformed input','Fix authentication or request fields.'),('429 / rate limit','Back off and review concurrency.'),('Timeout / uncertain completion','Check for duplicate work before retrying.')],
'stream-sequence': [('Request','Client sends one authenticated request.'),('Content deltas','Append incremental text as events arrive.'),('Completion','Handle the end marker and surface stream failures.')],
'client-config': [('Base URL','https://api.sealedin.ai/v1'),('API key','Keep the credential in a server or local secret store.'),('Model ID','Copy the exact identifier from /v1/catalog.')],
'model-three-lenses': [('Behavior','Does it respond to the task?'),('Capability','Does the answer satisfy the acceptance test?'),('Privacy','Who can access the data along the route?')],
'model-evidence-card': [('Code','Run isolated task-specific tests.'),('Extraction','Match values to source material.'),('Writing','Check the brief and continuity.'),('Agents','Validate tools, arguments and outcomes.')],
'eval-outcome-ledger': [('24 accepted','60% task success in this illustrative 40-task set.'),('8 incorrect answers','A response, but not a pass.'),('8 refusals','32 total responses: an 80% response rate.')],
'evaluation-loop': [('Fix the task set','Use representative synthetic inputs.'),('Record settings','Model, prompt and output limits.'),('Run and score','Success, refusal, latency and cost.'),('Review changes','Ship deliberately or roll back.')],
'privacy-boundaries': [('Your application','Plaintext, logs and external tools.'),('Gateway trust domain','Plaintext inside TDX; documented beta root access remains.'),('Upstream environment','Evidence and key binding checked by the gateway; model identity is a separate assumption.')],
'payment-boundaries': [('USDC on Solana','Purchase and claim services inside the gateway TD.'),('Other coins','Operator-run purchase service outside it sees newly issued keys.'),('Public-chain transactions','Inference confidentiality does not make payments private.')]
}
