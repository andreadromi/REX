# REX competitive engineering roadmap
Research date: 2026-11-29. Upstream feature claims are documented, not independently benchmarked.

## Competitors
- REA: https://github.com/morluto/rea — MIT for REA-authored code; native, managed, Electron, web, Android and other analysis routes; provider selection, evidence, CLI and MCP. See https://github.com/morluto/rea/blob/main/docs/reference/mcp-contracts.md.
- Craft Anything: https://github.com/storytold/craft-anything — MIT/Apache-2.0 repository; documented reconstruction and verification workflow, CLI/MCP and separate visible-only/deep modes. Catalog: https://github.com/storytold/craft-anything/blob/main/docs/tools.md.
- Ghidra MCP: https://github.com/bethington/ghidra-mcp — candidate native-analysis provider.
- LIEF: https://github.com/lief-project/LIEF — executable metadata and format inspection.
- JADX: https://github.com/skylot/jadx — Android decompilation.
- ILSpy: https://github.com/icsharpcode/ILSpy — managed .NET analysis.
- Playwright: https://github.com/microsoft/playwright — controlled web capture and regression testing.
- pywinauto: https://github.com/pywinauto/pywinauto — Windows UI automation.
- BinDiff: https://github.com/google/bindiff — binary comparison.
- reccmp: https://github.com/isledecomp/reccmp — AGPL-3.0; evaluate independently, not a default vendored dependency.

No upstream code is copied by this document. Verify the exact release, license, dependency notices, and tool terms before adopting code. Prefer optional installed providers with explicit user approval. Analyze only owned or authorized targets; no protection bypass, credential collection, or proprietary asset redistribution.

## Capability scope
| Target | Desired output | Existing REX status |
|---|---|---|
| macOS apps | Independent UI and functional specification, repeatable parity cases | Experimental accessibility and screenshot adapters; native compilation/runtime unverified |
| Web apps | Layout, behavior, responsive and accessibility contracts | Local browser adapter; integration unverified |
| Windows apps | UI tree, screenshots and behavioral tests | Planned |
| Android apps | Authorized package metadata, UI behavior and independent specification | Planned |
| Electron apps | Renderer/main architecture and feature contracts | Planned |
| .NET apps | Managed structure and feature contracts | Planned |
| Native CLI tools | Inputs, outputs, exit status and file-format behavior | Header inspection only |
| Games and simulations | Mechanics and repeatable test scenarios using authorized fixtures | Planned |
| File formats and local data | Read/write compatibility with synthetic fixtures | Planned |
| APIs and workflows | Contract compatibility from owned test services and sanitized recordings | Planned |

## Architecture: provider layer plus measured reconstruction
1. Capability discovery: report supported targets, installation readiness, license, operations and limitations. Never report an untested adapter as ready. Keep a small agent-facing surface; load specialized tools on demand.
2. Evidence normalization: bind observations to artifact digests, capture environment, provider/version, and a stable evidence ID. Preserve unknowns and contradictions; separate observed data from inferred semantics.
3. Reference contract: identify required states, interfaces, outputs, behavior, visual metrics and tests. Preserve approved baselines. Integrate main's reference-contract work with the QA Drift Ledger branch; do not overwrite concurrent changes.
4. Independent implementation and verification: generate specifications and tests first, then allow the user's coding agent to build the authorized target. Compare current and previous captures with the baseline; prioritize regressions and unresolved observations. No claims of complete internal equivalence.
5. Agent portability: one setup entry point, capability doctor, minimal permissions, local operation, and clear stop reasons. No automatic installation of commercial tooling or unapproved execution.
6. Validate with public-domain or appropriately licensed reference fixtures: macOS, web, CLI and file-format round trips first. Track required scenario coverage, regressions, human interventions, runtime and token usage when available. Report measured results only.

## What could distinguish REX
The differentiator is not tool count. It is persistent, evidence-bound reference contracts that follow an agent across changes and sessions, and a regression-aware correction loop that covers more than UI. REA and Craft Anything already document overlapping analysis and verification capabilities. Superiority must be demonstrated; uniqueness and virality are not established.

## Release gates
- Merge branches without losing reference-contract or Drift Ledger tests.
- Execute full Node tests and real MCP handshake.
- Validate browser and native adapters in their environments.
- Establish repeatable tests for each supported target type.
- Audit dependencies, licenses, permissions, data handling, and setup/uninstall.
- Keep experimental capabilities clearly marked. Do not publish until the user approves.
