# Completion checklist — freeze existing scope

This checklist supersedes informal completion percentages. Do not mark a capability complete based on a mock, an installed executable, or an agent's assertion. Each release gate requires a real execution and evidence appropriate to its declared scope. No new feature families until the outstanding gates are resolved.

## Current verified status (2026-11-30)

The full Linux suite passed **467/467, zero failures and zero skips** at commit ad4cd65. See [acceptance results](acceptance-results.md) for the exact CI evidence and limitations. The repository is public under MIT and includes a lockfile.

| Gate | Current status |
|---|---|
| CLI/core, runtime, browser, motion, pixels, exploration, MCP transport | Scoped automated integration acceptance passed |
| Ghidra headless call-edge fixture | Passed; selected-function pseudocode acceptance remains open |
| Live REA provider | Operator-reported smoke test; all-provider acceptance not established |
| Claude Code/Codex/Cursor | Full approved mission and stop/budget acceptance remains open |
| macOS/Windows native UI | Actual platform acceptance open |
| JADX/ILSpy | Actual engine acceptance open |
| Remote deployment | Loopback TLS passed; external deployment open |
| End-to-end app and benchmark | Open |

## Historical development evidence (before full Linux acceptance)

The following entries preserve earlier test records, including former blockers, private-repository status and pre-release hygiene tasks. They are historical, not current release status. The current table and linked acceptance evidence supersede them.

## Evidence recorded in this environment

- All 65 test files reconstructed from the repository, 346 tests, 341 passed, zero failed, five skipped; all test/source blobs in the local test suite checked against the staged tree.
- Real compiled ELF, PE and Mach-O fixtures and ZIP archives: passed selected structural and dependency checks; not equivalent to live platform execution.
- Core, IO, contracts, correction, AutoGoal, drift, persistence, loop, exploration planning, visual comparisons and evidence fusion: automated fixture tests passed; not a claim of exhaustive application behavior.
- Legacy web capture, managed/decompiler wrappers, native UI bridges, installer and MCP probe: mock or controlled fixture tests passed; real integrations still open.

## Release-blocking acceptance gates

| Capability | Required real acceptance evidence | State |
|---|---|---|
| CLI and core workflows | Run actual CLI entrypoint, positive and negative fixture contracts, persistent mission correction/regression | Passed on Linux for scoped CLI fixture workflows |
| Browser capture, Explorer, motion, pixels | Real browser on owned loopback fixtures, verify state replay, compare screenshots, detect intentional geometry and opacity changes, recapture and verify correction | Blocked here by browser policy; pngjs unavailable |
| MCP | Install declared SDK, run real stdio handshake and positive/negative tool invocation | Blocked here by dependency retrieval |
| Claude Code, Codex, Cursor | Install project configuration, connect real clients, run approved correction mission, check stop and budget behavior | Project-local CLI installation and local CLI loop pass; real client tests open |
| macOS | Build Swift helpers on macOS; measure an authorized visible fixture, match actual window and screenshot, exercise negative geometry cases | Requires macOS |
| Windows | Execute UIA helper with approved PID/HWND, capture corresponding screenshot, verify physical pixels and controls | Requires Windows and pywinauto |
| Ghidra | Analyze compiled fixture using actual installed headless engine, verify known call edge and selected-function pseudocode | Requires Ghidra/JDK |
| JADX | Decompile owned valid APK/DEX with actual JADX; verify expected generated files and failure path | Requires JADX and valid fixture |
| ILSpy | Decompile owned compiled managed assembly with actual ilspycmd; verify expected C# inventory and failure path | Requires .NET and ilspycmd |
| Remote analysis | Real authorized deployment with TLS, authentication, resource limits and failure tests; no production-readiness claim from local HTTP tests | Local TLS and authenticated CLI passed; deployment remains open |
| End-to-end and benchmark | Run same owned application scope for REX and comparator, measure fidelity, iterations, time and interventions without selecting only favorable cases | Open |

## Reproduce local Linux checks

From a trusted checkout with Node 22 and the relevant local compilers, nm, readelf, LLVM tools, Python and unzip:

```sh
REX_TLS_TEST=1 REX_NM_TEST=1 REX_ELF_DEPS_TEST=1 REX_ELF_TEST=1 \
REX_MACHO_TEST=1 REX_NATIVE_TEST=1 REX_PACKAGE_TEST=1 node --test
```

This command does not install tools, contact a paid service, or run a live browser/decompiler by default. See the existing integration documentation for opt-in tests. Skipped tests do not satisfy release gates. The project's remote deployment and real agent integrations must remain unadvertised as verified until their gates pass.

No new technology is required to close a gate merely to increase the number of files. Fix defects in the existing path and record evidence. Keep the repository private pending operator review.

### CLI and mission closure

Actual CLI entrypoint (matching repository blob) tested via subprocess, including help, exit codes, positive/negative gates, authorized runtime capture, draft/init, correction, later regression and stale attempt rejection. Two new CLI tests passed. Central cancellation now stops mission status, continuation and direct recording; a failed fresh web acquisition records missing measurements instead of preserving a prior passing result. Three additional regression tests passed. Cancellation is cooperative; it does not forcibly kill an already running subprocess or guarantee atomicity with external filesystem edits.

### Remote transport acceptance

Opt-in `REX_TLS_TEST=1 node --test test/remote-tls.test.js` requires OpenSSL. Real loopback TLS with an ephemeral certificate and the report server's actual request handler was tested via the CLI, including native analysis, Ghidra report retrieval, bad keys, missing artifacts and rejection of an untrusted certificate. This is a test harness, not an external deployment or production reverse proxy. No TLS verification bypass or paid service. Private certificate material is generated temporarily and removed.

### MCP dispatch checks

Published top-level tool argument schemas now enforced by a shared dispatcher; nested domain validation remains in each engine. Four new focused tests and five existing mission-tool tests passed. Real SDK handshake and client integration are still open.

### Installer acceptance

Actual CLI doctor, read-only plan and installation commands tested in temporary projects for all three agents, using the exact repository skill, MCP entrypoint and package manifest. Verified generated file contents, absolute paths and refusal to overwrite; 12/12 focused installer/setup tests passed. MCP entrypoint syntax checked, but its SDK and actual client connection remain unavailable. This closes only the project-local configuration generation criterion.

### Scoped core closure (AutoGoal, completion gate, persistence, regression)

The reviewed AutoGoal category and exclusions are now pinned in new policies and validated against the measured contract. Legacy/manual policies without goalScope are still supported; unknown top-level policy fields are rejected. Same-count IO regressions inside a single scenario are detected by case identity, and missing or changed-input observations require evidence rather than being called measured regressions. Mission initialization serializes the policy once; bounded stable reads reject oversized documents and symlinks where O_NOFOLLOW is supported, and temporary state files are synced before rename. Six new regression tests passed, 57/57 focused tests, and the reconstructed Linux suite returned 352 passed, 5 skipped, 0 failed out of 357. These scoped core checks do not establish crash recovery guarantees (directory fsync and adversarial tamper protection are not provided), live agent behavior or all-modality application equivalence. External acceptance gates remain unchanged.

### Evidence, intelligence, architecture and design core closure

Evidence Fusion now rejects non-JSON and sparse values and enforces a cumulative 16,000,000-byte UTF-8 canonicalization budget before assembling nested strings. Deep Intelligence propagates unresolved evidence dependencies without rewriting caller labels. Architecture Intelligence rejects misleading flag types and oversized metadata. Design DNA rejects unmeasured elements and changed role counts instead of passing on matching token distributions alone. These are scoped deterministic engine checks, not verification of independent provenance, inferred semantic architecture, live decompilation or native/browser style extraction. Five new tests; 59/59 focused tests and reconstructed suite 357 passed, 5 skipped, zero failed (362 total) on Linux Node 22.16.0. External acceptance gates remain open.

### Operational core consolidation

Runtime capture now snapshots validated arguments before asynchronous work and rejects sparse argument arrays. A failed fresh capture in an approved runtime mission invalidates earlier passing observations; a later fresh measurement can restore completion. Adaptive loop retains safe digest-based evidence identifiers up to 256 characters. Pixel codec rejects sparse legacy RGBA arrays. Project-local installer reads the skill through a bounded stable file handle and rejects symlinks where O_NOFOLLOW is supported. Five added tests, 33/33 targeted tests and 362 passed, 5 skipped, zero failed out of 367 in the reconstructed Linux suite. Actual local runtime execution and project configuration are tested, but live client hooks, browser PNG capture, external analyzers, and native integrations remain unverified. No automatic dependency installation or hostile executable containment is claimed.

### Runtime and PNG input validation

371 tests: 366 passed, zero failed, five skipped in the reconstructed local suite with the same real TLS/compiled/archive opt-ins. Approved runtime inputs are snapshotted before async mission checks; supplied runtime contracts reject impossible/contradictory input and output states. PNG adapter validates both file headers and sizes before calling a decoder, checks file stability and decoded dimensions. Four new tests pass, using real runtime execution and fixture PNG headers with injected decoder. Actual PNG/browser integration still requires pngjs and an available browser; live client and external gates remain unchanged.

### Additional native runtime and browser pixel evidence (2026-11-29)

- Real compiled C fixture: `REX_RUNTIME_NATIVE_TEST=1 node --test test/runtime-native.test.js` passed 1/1 in Linux Node 22.16.0. The executed runtime module and native test blob hashes matched the GitHub files. Four cases exercised exact binary stdout and stderr, nonzero exit status, timeout and output cap. This is scoped to trusted local programs; it does not establish arbitrary process containment or external platform acceptance.
- Real Chromium screenshots of an owned synthetic 64x64 HTML fixture were acquired using Python Playwright. Changing a 16x16 red rectangle to blue produced exactly 256 changed pixels out of 4096 (6.25%), localized to the expected tile; comparing the reference with itself passed with zero changed pixels. The repository PNG adapter blob matched the executed adapter, with its pixel comparison function reconstructed from the repository and an injected real Pillow PNG decoder. This demonstrates scoped visual comparison on real screenshots, not the official Node Playwright/pngjs integration or full browser mission replay. The ad hoc browser check is not part of the recorded Node suite.
- The current environment could not resolve registry.npmjs.org; the Node Playwright, pngjs and MCP SDK dependencies are absent. Real Claude Code, Codex and Cursor client acceptance remains open. The full suite has not been rerun with this added native test, and no release gate or overall completion percentage is changed solely by these focused results.

### Technical acceptance before agent-client acceptance

Agent-client tests (Claude Code, Codex, Cursor) are deferred to the final operator session, not waived. Keep all other release gates open until real evidence is recorded.

The live browser integration suite now includes a deliberate red-to-blue 16x16 pixel change, asserts the exact changed-pixel count and region and requires a fresh corrected recapture to pass both DOM and PNG comparison. Run with the declared Node dependencies installed:

```sh
REX_WEB_TEST=1 REX_MOTION_BROWSER_TEST=1 node --test test/web.integration.test.js test/motion-browser.test.js
REX_MCP_PROBE_TEST=1 node --test test/mcp-probe.test.js
REX_RUNTIME_NATIVE_TEST=1 node --test test/runtime-native.test.js
```

These commands run scoped acceptance checks; zero failures and zero skips in the selected runs are required. The newly added browser drift/recovery test has not been executed with the official Node Playwright/pngjs stack in this environment. The native runtime test was rerun and passed 1/1. macOS and Windows native capture, real Ghidra/JADX/ILSpy, remote deployment and end-to-end benchmark remain separate release gates. Do not make the repository public on the strength of a test count or estimated percentage alone.

### MCP catalog and dispatch acceptance

The production catalog is now importable separately from the SDK transport. All 26 default tool handlers accept valid fixtures and reject missing/extra top-level arguments; three optional persistent mission handlers and two optional remote handlers are exercised through the same dispatcher. Remote calls use a real authenticated loopback report server; persistent writes require explicit operator mode and reject stale attempts. Four fixed-tolerance tools no longer advertise ignored options (motion profile, IO, behavior, contract). Focused suite: 12/12. Reconstructed Linux suite with native runtime, TLS and compiled/archive opt-ins: 376 tests, 370 passed, zero failed, six skipped. The additional skip is the newly added browser correction integration test. The SDK transport and actual agent clients are still unverified; do not confuse catalog coverage with MCP protocol or client acceptance.

### MCP transport probe regression coverage

The stdio acceptance probe now checks eight stages, including missing and extra argument rejection, unknown-tool rejection and recovery with a subsequent valid call. It refuses non-boolean error flags and unrelated tool errors. Node 22.16.0/Linux targeted synthetic-server suite: six passed, zero failed, one skipped (official SDK integration). The full suite has not been rerun for these changes. Official SDK availability and actual agent-client acceptance remain open; no release gate is closed by these synthetic tests.

### Operator acceptance and release hygiene

See [final acceptance](final-acceptance.md) for the operator-run test sequence and evidence checklist. A root package-lock.json was not present at review; generate and audit a lockfile in a trusted network-enabled environment before release. The conventional root LICENSE, SECURITY.md and CONTRIBUTING.md files were not found at review; confirm license choice, dependency notices, vulnerability reporting and contribution policy before any public release. No license is selected and no public release is authorized by this checklist. End-to-end benchmark results and external acceptance remain outstanding.
