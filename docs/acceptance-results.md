# Acceptance results

## Verified automated baseline — 2026-11-30

| Field | Value |
|---|---|
| Tested commit | [ad4cd65](https://github.com/andreadromi/REX/commit/ad4cd65f87c1c27ec37725be0329fa3f52bd2a59) |
| Workflow | [REX full integration acceptance](https://github.com/andreadromi/REX/actions/runs/46410139089) |
| Environment | Ubuntu 24.04, Node 22, Java 21 |
| External tools | Chromium via Playwright; Clang, LLVM, LLD, binutils, OpenSSL; Ghidra 11.3.2 (official archive checked against release SHA-256) |
| Tests | 467 |
| Passed | 467 |
| Failed / cancelled / skipped | 0 / 0 / 0 |

The job completed successfully and its TAP output reports those exact counts. The [workflow](../.github/workflows/rex-full-acceptance.yml) enables every identified opt-in test and requires zero failures and zero skips. The full TAP output is attached to the GitHub run subject to artifact retention.

The preceding [standard CI run](https://github.com/andreadromi/REX/actions/runs/46406595267) passed on Node 20 and 22; the Node 22 job reported 451 passed and 16 skipped with only the MCP probe opt-in enabled.

### What the full run establishes

- Actual MCP stdio transport and recovery, with a real SDK and a subordinate test provider.
- Real Chromium capture, reversible fixture exploration, CSS motion sampling, localized pixel drift and corrected recapture.
- Real compiled ELF dependency and symbol checks, Mach-O/PE cross-compiled fixtures and archive inspection.
- Real native fixture runtime and authenticated loopback TLS tests.
- Real headless Ghidra fixture import and a known static call edge.
- Core, contracts, evidence fusion, correction, installation and persistent mission regression tests.

These are scoped fixture and integration results, not proof of total application equivalence or every REA capability.

### Operator-reported local smoke test (not independent CI evidence)

On macOS, the operator reported a clean installation with 450 passed / 17 skipped, no npm audit findings, 26 core tools and 263 discovered REA tools, and successful invocation of `open_bundle_resources` through REX. This establishes a reported live-provider smoke test only; reproducible sanitized logs, provider version and full target-specific acceptance are not included in this repository.

### Remaining acceptance gates

Actual native macOS and Windows UI capture; complete Claude Code/Codex/Cursor mission acceptance; actual JADX and ILSpy runs; selected-function Ghidra pseudocode acceptance beyond the tested call-edge fixture; production remote deployment; end-to-end independent implementation of an authorized application and controlled comparative benchmarks. More autonomous orchestration is a development goal, not a currently verified capability.

For every new acceptance result, record the exact commit, tool versions, approved scope, commands, failures, skips and sanitized evidence. See [operator runbook](final-acceptance.md).
