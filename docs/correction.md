# Autonomous correction planning

Use `rex_correction` via MCP or `node src/cli.js correction reference.json previous.json target.json`. The approved reference contract supplies required scenarios and modalities. Previous and current captures are independently evaluated using the same baseline. The planner prioritizes unresolved reference evidence, missing target observations, newly failing previously passing scenarios, and remaining differences.

A correction is recognized only when a previously nonpassing check passes. A disappeared observation is obscured, never fixed. Regression classification includes failed previously passing checks and selected increasing numeric discrepancy counts. Equal or decreasing counts inside a still-failing check may conceal individual regressions; use the detailed Drift Ledger for structured snapshots.

The output is a bounded task list for the coding agent. It does not edit code, run applications, recapture observations, control agent permissions, or guarantee completion. The seven logic tests passed in an isolated JavaScript runtime.
