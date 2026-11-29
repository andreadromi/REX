# Persistent mission (experimental)

A mission policy contains schemaVersion=1, reference (a Reference Contract), optional evidence {artifactSha256,required} and optional exploration {start,states,maxDepth}. Supply observations as {target, evidence?, transitions?}. The latter two must be approved in the policy; all supplied data remains untrusted. The approved reference must pass its own required checks.

```sh
node src/cli.js mission-init .rex/mission policy.json
node src/cli.js mission-step .rex/mission observations.json
node src/cli.js mission-status .rex/mission
```

Create the parent directory first. Each step evaluates the same policy, checks current and previous target observations, and combines missing evidence, regression and exploration tasks. A passing contract alone is not enough if required evidence or exploration remains incomplete. The CLI records attempts under a single-writer lock and atomically replaces state; identical inputs consume budget and eventually stop. Default maximum is 12 attempts, with three consecutive identical replays after the first triggering a stop. A previously passing mission can record later regressions within the budget. Stop is terminal until a new approved mission is initialized. State and policy documents are limited to 4 MiB each; current and previous target data share that state limit.

A digest detects accidental policy or last input changes; it does not authenticate measurements, resist an adversary who rewrites the state and hashes, or guarantee durability across a power loss. Treat the directory as private and trusted; remove stale lock files only after confirming the writer is no longer active. No network calls, shell execution, automatic editing, or native capture is performed. The agent must collect authorized observations. MCP rex_mission_plan is stateless and cannot certify a persisted session.

Seventeen tests passed in Node.js 22.16.0, including actual filesystem persistence and lock contention. The tested files and their dependencies match the Git tree. Previous target integrity is checked, JSON object-key ordering does not reset the identical-input stall counter, and initial status returns concrete tasks. State schema 2 is incompatible with the earlier experimental schema 1; initialize a new approved mission. Array ordering and changing observations may still defeat identical-input detection; the absolute attempt budget remains enforced.

## Synthetic example

```sh
mkdir -p .rex
node src/cli.js mission-init .rex/example examples/mission-policy.json
node src/cli.js mission-status .rex/example
node src/cli.js mission-step .rex/example examples/mission-observations.json
```

This is a deliberately synthetic fixture, not a real artifact analysis. CLI and MCP transports still require separate integration testing.

A `loop.cancel` marker now cooperatively stops status/continuation and direct recording, including after a passing attempt; recorded history remains unchanged. Runtime capture checks before and after execution, and failed fresh web acquisition records missing observations under the approved policy and expected-attempt guard. Cancellation does not guarantee atomicity against concurrent external filesystem changes or forcibly stop a running child process. A failed web capture response includes `captureFailed:true`; the persisted contract remains incomplete until a valid fresh measurement is recorded.

New AutoGoal policies include `goalScope` with target kind, proposed exclusions and scenario/category identities. On mission initialization/evaluation these must agree with the measured contract; manual and older policies without this field remain supported. Unknown top-level policy fields fail. IO regression detection uses case identities even when the count of failures stays constant; missing observations or changed inputs call for evidence collection. Mission documents are read through bounded file handles with stability checks, and temp state files are synced before atomic rename. This is not tamper-proof storage or a guarantee against all crashes.
