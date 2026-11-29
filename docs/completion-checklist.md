# Completion checklist — freeze existing scope

This checklist supersedes informal completion percentages. Do not mark a capability complete based on a mock, an installed executable, or an agent's assertion. Each release gate requires a real execution and evidence appropriate to its declared scope. No new feature families until the outstanding gates are resolved.

## Evidence recorded in this environment

- All 62 test files reconstructed from the repository, 340 tests, 335 passed, zero failed, five skipped; all test/source blobs in the local test suite checked against the staged tree.
- Real compiled ELF, PE and Mach-O fixtures and ZIP archives: passed selected structural and dependency checks; not equivalent to live platform execution.
- Core, IO, contracts, correction, AutoGoal, drift, persistence, loop, exploration planning, visual comparisons and evidence fusion: automated fixture tests passed; not a claim of exhaustive application behavior.
- Legacy web capture, managed/decompiler wrappers, native UI bridges, installer and MCP probe: mock or controlled fixture tests passed; real integrations still open.

## Release-blocking acceptance gates

| Capability | Required real acceptance evidence | State |
|---|---|---|
| CLI and core workflows | Run actual CLI entrypoint, positive and negative fixture contracts, persistent mission correction/regression | Open (module tests pass) |
| Browser capture, Explorer, motion, pixels | Real browser on owned loopback fixtures, verify state replay, compare screenshots, detect intentional geometry and opacity changes, recapture and verify correction | Blocked here by browser policy; pngjs unavailable |
| MCP | Install declared SDK, run real stdio handshake and positive/negative tool invocation | Blocked here by dependency retrieval |
| Claude Code, Codex, Cursor | Install project configuration, connect real clients, run approved correction mission, check stop and budget behavior | Open; no real client tests |
| macOS | Build Swift helpers on macOS; measure an authorized visible fixture, match actual window and screenshot, exercise negative geometry cases | Requires macOS |
| Windows | Execute UIA helper with approved PID/HWND, capture corresponding screenshot, verify physical pixels and controls | Requires Windows and pywinauto |
| Ghidra | Analyze compiled fixture using actual installed headless engine, verify known call edge and selected-function pseudocode | Requires Ghidra/JDK |
| JADX | Decompile owned valid APK/DEX with actual JADX; verify expected generated files and failure path | Requires JADX and valid fixture |
| ILSpy | Decompile owned compiled managed assembly with actual ilspycmd; verify expected C# inventory and failure path | Requires .NET and ilspycmd |
| Remote analysis | Real authorized deployment with TLS, authentication, resource limits and failure tests; no production-readiness claim from local HTTP tests | Open |
| End-to-end and benchmark | Run same owned application scope for REX and comparator, measure fidelity, iterations, time and interventions without selecting only favorable cases | Open |

## Reproduce local Linux checks

From a trusted checkout with Node 22 and the relevant local compilers, nm, readelf, LLVM tools, Python and unzip:

```sh
REX_NM_TEST=1 REX_ELF_DEPS_TEST=1 REX_ELF_TEST=1 \
REX_MACHO_TEST=1 REX_NATIVE_TEST=1 REX_PACKAGE_TEST=1 node --test
```

This command does not install tools, contact a paid service, or run a live browser/decompiler by default. See the existing integration documentation for opt-in tests. Skipped tests do not satisfy release gates. The project's remote deployment and real agent integrations must remain unadvertised as verified until their gates pass.

No new technology is required to close a gate merely to increase the number of files. Fix defects in the existing path and record evidence. Keep the repository private pending operator review.
