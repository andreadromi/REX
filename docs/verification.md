# Verification

The pure engines and filesystem session were exercised in Node.js 22.16.0: 56 tests passed, including the 15,000-node evidence graph, extreme motion values, baseline integrity, concurrent evaluation lock, retry limits and seven Drift Ledger regressions. This local run used the core modules and unit tests, not the full repository environment. Browser/PNG, MCP transport, macOS and Ghidra integrations require actual runtime validation. No public benchmark has been established.

Run the full suite with:

```sh
npm install
npm run check
npx playwright install chromium
REX_WEB_TEST=1 npm test
```

The browser test starts a local ephemeral server. The macOS and Ghidra adapters require their respective environments. A passing comparison applies only to measured observations. The multi-modal audit still trusts caller-supplied reports. Drift Ledger does not capture or edit applications itself.

The reference-contract and Drift Ledger branches have been reconciled. A combined integration run is still required; prior individual test results do not certify the merged commit.

Provider routing and IO parity: 15 new synchronous logic cases passed in an isolated JavaScript runtime. Combined contract IO, CLI and MCP integration tests remain to be executed in Node.js.

Six additional signature logic tests passed in the isolated JavaScript runtime. Filesystem artifact hashing test is committed but awaits actual Node execution.

Ghidra provider: eight focused importer tests passed in Node.js 22.16.0; repository blob hashes match all three tested files. A separate opt-in real headless test is committed but not executed because Ghidra is unavailable in the development environment. Native exporter compilation and headless run remain pending.

Remote report client/server: two Node.js 22.16.0 test cases with multiple assertions passed using a real loopback HTTP server and synthetic Ghidra report. Remote MCP and production HTTPS deployment are not yet tested.

Autonomous Explorer planner: ten synchronous tests passed in isolated JavaScript. Browser/native execution not yet connected.

Correction Director: seven synchronous tests passed using the actual contract comparators in isolated JavaScript. Agent integration and combined runtime tests pending.

Web explorer: Node.js 22 authorization test passed; real Chromium fixture test did not complete (ERR_BLOCKED_BY_ADMINISTRATOR on local fixture navigation). No browser execution success claimed.

Design DNA: nine synchronous token-profile and distribution tests passed in isolated JavaScript. No native material capture or artistic-quality benchmark is claimed.

Deep Intelligence evidence fusion: ten synchronous cases passed in isolated JavaScript. No independent source authentication or automatic provider execution has been demonstrated.

Mission planner: seven new synchronous cross-component tests passed in isolated JavaScript; filesystem session tests committed, Node execution pending.

Mission workflow: 17/17 passed in Node.js 22.16.0 against actual filesystem state, including integrity of the previous target, canonical object-key stall detection and initial task output. Scope: mission modules and their dependencies only; no MCP transport or real app test claimed.

Runtime fixture capture: 6/6 tests passed in Node.js 22.16.0 on Linux; actual child processes and output were tested, not mocked. CLI integration, macOS runtime, untrusted-code sandboxing and dynamic instrumentation are not validated or implemented.

Combined runtime/mission modules: 26/26 passed in Node.js 22.16.0 on Linux, including three new runtime-contract tests and an end-to-end real-process capture -> contract -> persisted mission -> passing correction -> regression. CLI and MCP transport still need separate testing.

Persistent mission tool handlers: 31/31 combined runtime and mission tests passed in Node.js 22.16.0, including five new tests for opt-in startup configuration, policy pinning, read-only defaults, stale attempt rejection and restart. Actual MCP SDK transport is not tested; the SDK was unavailable in the local test runtime.

Built-in ELF: 7/7 Node.js 22.16.0 tests passed on Linux, including an actual compiled C fixture with SHA-256 and independent readelf section-name checks. CLI routing and external LIEF integration are not validated. LIEF installation was unavailable.

Built-in thin Mach-O: 5/5 Node.js tests passed, including real ARM64 and x86_64 cross-compiled Apple object files compared with LLVM section listings; no macOS execution, universal binary or full linked app validation claimed.

Unified native parser: 5/5 Node.js tests passed on Linux, including real cross-compiled PE and assembled universal Mach-O fixtures compared to LLVM. No runtime or decompilation claim.

Native evidence bridge: combined 8/8 new native and bridge tests passed in Node 22 on Linux, including compiled PE, ELF and universal Mach-O fixtures. Exact source blob hashes checked. CLI transport remains untested in this run.

Native/remote combined suite: 13/13 passed on Node.js 22 Linux, including actual loopback HTTP parsing, digest mismatch, symlink refusal, authentication and default-disabled mode. CLI/MCP SDK transport and production deployment are not tested by this suite.

Native, remote and setup combined suite: 18/18 passed in Node.js 22.16.0 on Linux. Setup tests exercise file generation and dependency resolution without touching user client configs. This is a selected suite, not a full repository or MCP handshake run.

Package inventory: 6/6 Node.js 22.16.0 tests passed, including independently generated ZIP and synthetic ASAR fixtures. Real APK and Electron-produced ASAR, CLI and client integration not validated.

AutoGoal and adaptive continuation: 9/9 focused tests passed in Node.js 22.16.0, including actual persistent mission state and incomplete-stop behavior. CLI/MCP wiring and real client restart not verified in this run.

Adaptive goal and loop suite: 44/44 passed in Node.js 22.16.0, including the prior runtime/mission tests, nine AutoGoal/iteration tests, and four actual subprocess tests of the experimental Stop hook with synthetic events. Client-side Claude Code execution, MCP transport and end-to-end automatic capture remain unvalidated.

AutoGoal direct runtime capture: 51/51 selected runtime, mission, goal and hook tests passed locally in Node.js 22.16.0, with no skips or failures. Seven new tests cover direct draft generation, unknown evidence, real capture/record, policy pin, changed cases, exhausted budget and incompatible mission scope. This is not the entire repository suite or actual client transport validation.

Screen goal bridge: 6/6 synchronous cases passed in isolated JavaScript with a test-only Buffer shim and digest placeholder. Actual Node Buffer, hashing, PNG capture, persisted large images and browser integration remain untested in this run.

Screen goal and lossless codec: 61/61 selected runtime, mission, AutoGoal, hook and screen tests passed in Node.js 22.16.0, with no skips or failures. Actual Buffer/zlib and local filesystem persistence were tested; screen fixtures are synthetic, not live UI captures. Four codec/bundle cases were added after the six screen cases. CLI wiring is committed but not executed in this run.

Exploration goal bridge: 67/67 selected Node.js tests passed with no skips or failures, including six new tests using supplied synthetic graph/screen fixtures. Browser execution, CLI wiring and full repository validation remain pending.

Discovery proposals: 6/6 new Node.js tests passed; browser lifecycle exercised with a mock, not real browser navigation. CLI/MCP wiring remains untested.

Visual localization: six new tests passed, bringing the selected runtime/mission/AutoGoal/screen/discovery/exploration suite to 79/79 in actual Node.js 22.16.0, no skips or failures. All tested source and test blob hashes are checked against the resulting tree. This is not a full repository run or a live browser/client test.

Unified exploration capture: selected suite rerun locally on Node.js 22.16.0, 84/84 passed, no skips. Five added tests exercise actual graph/goal logic with mocked browser and PNG decode; live browser, PNG, full repository and MCP transport are not verified. Playwright, pngjs and SDK were unavailable in the selected local workspace.

Multichannel motion: 89/89 selected tests passed in Node.js 22.16.0, including five new motion tests with mocked DOM/browser and actual contract/AutoGoal evaluation. Live browser acquisition and MCP transport are not verified. CLI/MCP wiring was not exercised by this selected suite.

Motion timeout and live fixture: selected Node.js 22.16.0 suite reports 90 passed, 0 failed, 1 skipped (the real browser fixture). Actual Playwright import failed with ERR_MODULE_NOT_FOUND. Mock timeout and resource cleanup tested.

Persistent web capture missions: 95 passed, 0 failed, 1 skipped in a selected local Node.js 22.16.0 suite (96 tests). Five new tests exercise approved target pinning, fresh capture/record, failure -> passing correction -> regression, missing state, cancellation, stale attempt and budget with a simulated browser and decoder. Actual browser, optional combined motion path, CLI wiring and MCP client integration remain unvalidated.

Combined web mission motion guard: 96 passed, 0 failed, 1 skipped in selected local Node.js 22.16.0 tests. Both missing and changed target motion fail the gate; matching simulated motion and screens pass. Live browser and agent transport remain untested.

Native window bridge: 5/5 focused tests passed in Node.js 22.16.0 on Linux, including Retina point/pixel pairing, missing categories, ambiguous windows, geometry changes and pixel discrepancies. The two tested source blobs were checked against the staged tree. Swift helper changes and CLI wiring remain untested on macOS; no live native capture claimed.

Native window file bridge: 8/8 focused native tests passed in actual Node.js 22.16.0, with real temporary JSON/PNG-header files and mocked image decoding in three new cases. This is a separate focused suite, not a combined full repository run. CLI, pngjs and native Mac acquisition remain unverified.

Architecture map: 14/14 focused Node.js 22.16.0 tests passed (6 new and 8 existing Ghidra importer tests), including a 15,000-node synthetic chain. Ghidra was not available; CLI and MCP wiring remain untested. Exact tested source and dependency blob hashes verified before commit.

ELF symbols: selected architecture/Ghidra/nm suite 17/17 passed in Node.js 22.16.0 with GNU nm 2.44 and a real compiled C fixture. Three new tests include static/dynamic symbols, digest and approval. No artifact execution, Ghidra run, full repository run or MCP handshake claimed.

ELF direct dependency parser: 4/4 focused Node.js 22.16.0 tests passed, including actual compiled executable and shared library checked against readelf, removed section table and malformed synthetic ELF32 both endian fixtures. No full repository run, CLI execution or runtime dependency resolution claimed.

ELF dependency evidence: selected architecture/Ghidra/nm/dependency suite passed 22/22 in Node.js 22.16.0 with real C compilation, nm and readelf; no failures or skips. Five new tests compared to the previous 17-test suite. This does not validate Ghidra execution, the full repository, CLI or MCP transport.

Transitive ELF dependency inventory: 26/26 selected tests passed, 0 skipped, using Node 22.16.0, GNU cc/nm/readelf and real compiled artifacts. Four new tests include cyclic graph traversal, missing/ambiguous candidates, absent tables and pinned real artifacts. CLI and MCP transport not tested. No full repository or actual dynamic-loader resolution claim.

Ghidra headless wrapper: 17/17 selected Node.js 22.16.0 tests passed (3 new subprocess tests using a synthetic launcher and 14 graph/importer tests). Actual Ghidra, JADX and ILSpy were unavailable. This verifies the wrapper protocol and rejection logic, not decompilation, CLI wiring or real Ghidra compatibility.

Selected-function pseudocode importer: 21/21 selected Node.js 22.16.0 tests passed (4 new importer tests plus the 17 headless/graph/importer tests). Java RexDecompile exporter is not compiled or executed; actual decompilation, automated invocation and MCP transport remain unverified. Synthetic report validation is not evidence of real Ghidra compatibility.

Automated selected-function orchestration: 25/25 selected Node.js 22.16.0 tests passed, including four new real subprocess tests with a synthetic launcher. An initial test fixture escaping error was corrected before rerun. The second-stage argument protocol, selection, digest mismatch and unknown evidence were tested. Ghidra, JADX, ILSpy and actual Java exporter execution remain unavailable/unverified; mission evidence is returned, not automatically recorded.

Decompilation mission evidence: selected suite 27/27 passed in Node.js 22.16.0, including two new real filesystem mission tests with synthetic Ghidra reports. Missing pseudocode availability blocks otherwise passing IO; complete supplied evidence passes; subsequently missing evidence and conflicting fingerprints block completion. This does not establish correctness of pseudocode or live Ghidra support. The tests exercise the existing evidence API, not automatic mission orchestration.

Managed decompiler adapters: 5/5 focused tests passed on Node.js 22.16.0, exercising real temporary files, symlink refusal, source budgets and subprocesses with synthetic JADX and ILSpy launchers. Real engines were unavailable; input fixtures are synthetic headers, not real managed applications. CLI wiring not exercised.

Managed source evidence: selected managed adapter/evidence suite 8/8 passed in actual Node 22.16.0, including three new digest, missing-path and malformed-record tests. Exact new source/test and fusion blobs checked. Actual decompiler engines, CLI and MCP transport remain unvalidated.

Windows window bridge: 13/13 selected native window tests passed in Node.js 22.16.0 (5 new cases and 8 prior macOS bridge cases). Python capture helper passed py_compile on Linux, not actual Windows UIA execution. Synthetic physical-pixel and enabled-state fixtures; no automated screenshot capture or live Windows validation. Tested JS and Python blobs verified before commit. CLI wiring remains untested.

Windows file bridge: 16/16 selected native window tests passed in Node 22.16.0 (3 additional file bridge cases). Real temporary file reads, mock PNG decoding, approval and dimensions checked. Live UIA, pngjs and CLI remain unvalidated. Source/test blobs checked before commit.

Project installer: 11/11 selected setup/installer tests passed in Node.js 22.16.0, six new cases covering all three project layouts, read-only preview, conflicts, symlink ancestors, invalid input and repeat installation. No actual Claude Code, Cursor, Codex or MCP SDK available. CLI wiring not executed. Filesystem tests use isolated temporary projects; no changes to user machine configuration.

MCP probe: combined setup/install/probe suite 15 passed, 0 failed, 1 skipped in Node.js 22.16.0. Four new tests use real subprocesses implementing a synthetic server; negative comparison, absent tools, malformed output, premature exit and timeout are checked. The opt-in real MCP handshake was skipped; SDK unavailable. CLI wiring not run.

Combined local QA (not entire repository): restored exact reference/target examples; selected 50 test files produced 262 passed, 0 failed, 3 skipped with REX_NM_TEST, REX_ELF_DEPS_TEST, REX_ELF_TEST, REX_MACHO_TEST, REX_NATIVE_TEST and REX_PACKAGE_TEST enabled. After legacy capture hardening, 51 test files produced 266 passed, 0 failed, 3 skipped; focused capture/motion/web mission suite 16/16. The mock capture tests cover explicit approval, unique new output, fresh contexts, restricted requests and state stability. Separate live browser attempts failed at ERR_BLOCKED_BY_ADMINISTRATOR; the npm registry lookup failed EAI_AGAIN. Existing bundled Playwright core was used for that browser attempt; no restriction bypass. Real MCP and external engines remain unvalidated. The updated live web integration fixture was not executed here. These counts are for a selected local suite, not all repository tests.

Reconstructed local suite covering all 62 repository test files: 338 total, 333 passed, 0 failed, 5 skipped after restoring the older tests. After Design DNA device-px and layout token interoperability fixes: 340 total, 335 passed, 0 failed, 5 skipped. Node.js 22.16.0 on Linux, opt-in real ELF, ELF dependencies, nm, Mach-O, PE/universal and ZIP fixture tests enabled. The five skipped cases are real Ghidra, actual MCP server, live motion, live explorer and live web capture/PNG comparison. Browser attempts separately failed at ERR_BLOCKED_BY_ADMINISTRATOR; npm registry DNS failed EAI_AGAIN. No claim that CLI/MCP entrypoints were executed or native/platform integrations validated. All 62 test blobs and the 57 local JS source blobs are checked against the staged tree, alongside the two reference fixtures. Remaining completion gates are tracked in docs/completion-checklist.md.

Consolidation: actual CLI entrypoint restored and Git blob hash matched de399d478fa82f88e92961416c0a95f8130eb1c1. Two actual subprocess CLI tests and three cancellation/capture-failure regressions passed; targeted suite 44/44. Combined local suite (64 test files) 345 total, 340 passed, 0 failed, 5 skipped in Node 22.16.0 on Linux, using previously enabled real binary and archive fixtures. Skipped Ghidra, actual MCP handshake, live motion, live explorer, live web/PNG. The CLI acceptance gate is passed for the tested scope only. No real client or external decompiler claimed.

Actual remote CLI TLS test passed on loopback with OpenSSL 3.5.5 and the real report-server request handler. Full reconstructed suite with 65 test files: 346 total, 341 passed, 0 failed, 5 skipped. Same five live integrations skipped as before. This verifies transport/authentication in the scoped test harness, not an external cloud deployment, real Ghidra decompilation or production resource/security controls.

MCP dispatch hardening: 9/9 focused tests passed on Node 22.16.0 (4 new schema/dispatcher tests and 5 existing mission-tool tests). Checks required and unexpected arguments, supported type/range/pattern constraints and prevents invalid requests reaching handlers. Actual IO implementation invoked for positive and negative cases. This is not a real MCP SDK/stdio handshake; the SDK remains unavailable. Full server wiring was changed but transport is not executed here.

Actual installer CLI integration: 12/12 focused tests passed on Node 22.16.0, including new test executing doctor, plan, install and duplicate-install refusal for Claude Code, Codex and Cursor using exact repository SKILL.md, package.json and mcp.js. No live SDK or client connection. Combined suite before installer test: 350 total, 345 passed, 5 skipped, 0 failed.

Scoped core closure: six new goal-closure tests, 57/57 targeted tests passed; full reconstructed suite 357 total, 352 passed, 0 failed, 5 skipped on Node.js 22.16.0/Linux with real TLS and compiled/archive fixture opt-ins. Scope pinning, category validation, intra-scenario IO regression, missing observations, serialized initialization and bounded persistence verified. No new live external integrations verified. Changed source/test Git blob hashes matched local tested files before commit.

Four engine consolidation: 59/59 focused tests, 362 total, 357 passed, 0 failed, 5 skipped in the full reconstructed local suite (same opt-in compiled/ZIP/TLS fixtures as before). Changed source/test hashes checked against staged Git tree. Skipped real Ghidra, MCP, browser motion, browser explorer and browser capture. Evidence provenance is supplied, architecture graph is imported, design coverage is measured-token only; no new live integrations verified.

Operational consolidation: 33/33 focused tests and 367 total, 362 passed, 0 failed, 5 skipped in the reconstructed local Node 22.16.0/Linux suite with the same opt-in compiled/ZIP/TLS fixtures. New regression cases exercise real runtime capture failure/recovery, approved argument snapshots, long evidence task identifiers, sparse RGBA rejection, and bounded installer skill reads. Source/test blobs checked against staged Git tree. External acceptance gates unchanged; actual agent clients and PNG/browser integration remain unverified.

Runtime/PNG input closure: full reconstructed Linux suite on Node 22.16.0 with TLS and compiled/archive fixtures enabled: 371 total, 366 passed, zero failed, five skipped. Four new regression tests. Runtime mission snapshots approval and arguments before asynchronous preflight; runtime contract rejects sparse/NUL args and contradictory unknown output, and copies argument arrays. PNG input uses bounded stable reads, validates dimensions before allocation/decoder invocation and checks decoded dimensions. PNG decoder injection was used for the new tests; actual pngjs/browser decoding is not verified. Updated the previous unknown-runtime fixture to omit its contradictory output, now explicitly rejected by the new test. No additional external gate closed.

MCP catalog acceptance: 26 default and five optional actual tool handlers exercised without SDK transport. 12/12 targeted tests passed; full reconstructed local suite 376 total, 370 passed, zero failed, six skipped on Node 22.16.0/Linux with REX_RUNTIME_NATIVE_TEST, TLS, NM, ELF dependencies, ELF, MACHO, NATIVE and PACKAGE opt-ins. Updated runtime-native and browser integration test blobs matched the current repository. Three changed catalog/transport/test blobs checked against staged tree. The official MCP SDK and agent clients, browser/PNG integration and real external decompilers remain unverified.


### Cloud acceptance evidence (2026-11-29)

GitHub Actions run 46307168054 on workflow commit 62973fe70f50154d6782f294ecf14b8f2d3a0df5: browser/MCP 10 passed, Ghidra 12 passed, Windows and macOS parser smoke tests each 4 passed and 1 skipped (LLVM fixture opt-in). Total 30 passed, 0 failed, 2 skipped. Actual Node SDK handshake, Chromium capture/replay/drift correction, CSS motion and reversible browser exploration passed. Ghidra 11.3.2 with Java 21 recovered the compiled fixture's known call edge and matching digest. Selected-function pseudocode, JADX, ILSpy, native GUI, real agent clients and external deployment remain open. These results apply to the tested branch, not a merged release. https://github.com/andreadromi/REX/actions/runs/46307168054
