# Reference Contract (experimental)

A reference contract records named scenarios and explicitly required measured modalities. Each scenario's observations may contain snapshot, pixels, motion or behavior. Pixels use width, height and an RGBA byte array (up to one million pixels). The target submits observations, not pass flags. The evaluator recomputes each comparison, flags missing observations and refuses unresolved reference transitions. Extra target scenarios are flagged. Scope is limited to supplied measurements; the capture authenticity and completeness of the reference are not independently established. Maintain the approved contract outside agent-editable files. This module is not yet wired to persistent sessions or automatic capture. Use the CLI or rex_contract MCP tool.

```sh
node src/contract-cli.js examples/contract-reference.json examples/contract-target.json
```

The example fails because the required behavior evidence is missing. Exit 0 means all required observed comparisons passed, 1 means mismatch/missing coverage, 2 means invalid data.
