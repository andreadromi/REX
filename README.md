# REX — Reverse Engineering Extended

An open-source-oriented, agent-native fidelity layer for authorized software analysis and independent implementation. REX is a **component for AI coding agents**, not a desktop application.

## Status: development prototype (0.1.0)

The initial core compares structured reference and target snapshots, reports objective discrepancies, prioritizes corrections, and supplies a completion gate. It does not yet capture UI automatically, decompile binaries, infer hidden architecture, measure pixels or animations, or guarantee application equivalence. Snapshots must come from trusted measurements. A passing report applies only to supplied observations.

## Quick start

Requires Node.js 20+.

```sh
npm test
node src/cli.js compare examples/reference.json examples/target.json
node src/cli.js direct examples/reference.json examples/target.json
node src/cli.js gate examples/reference.json examples/target.json
```

The example deliberately contains discrepancies. Compare and direct return 0 when a report is generated. Gate exits 1 on mismatch, 2 on invalid input, and 0 on agreement.

## Agent integration

- Read [SKILL.md](SKILL.md) for the repeatable fidelity loop.
- Optional MCP adapter: run `npm install`, then `npm run mcp`. Configure the client to launch `node /absolute/path/to/REX/src/mcp.js` using stdio. Tools: `rex_compare`, `rex_direct`. MCP integration is not yet end-to-end validated.
- Use the same approved reference for every correction cycle. Do not edit the reference to manufacture a passing result.
- The core never executes analyzed applications or changes source code.

## Snapshot contract

Version 1 uses explicit stable state and element IDs, one coordinate unit (pt or css-px), viewport size, semantic role, bounds, scalar design properties and optional observed behavioral checks. Colors and other strings must use a consistent canonical representation. Missing or unexpected captured items are differences. Numeric geometry and style tolerances default to 0.5 and 0.01 respectively. Geometry tolerances apply in the declared unit. The same canonical capture procedure must be used on both sides.

## Architecture and roadmap

1. Fidelity Core, Director, Gate — initial implementation.
2. Reproducible reference capture and reference hashes, with read-only baselines.
3. Native macOS accessibility and screenshot adapters, browser adapter and event replay.
4. Evidence graph and behavioral coverage, adapters to licensed analysis tools, and continuous agent hooks.
5. Public benchmarks for actual task fidelity and human interventions.

Use REX only on applications and systems you own or have permission to analyze. Respect software licenses and applicable law; do not bypass access controls or extract secrets. The repository remains private during development; license selection and public release are pending.
