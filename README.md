# REX — Reverse Engineering Extended

**An agent-native evidence and fidelity engine.** REX is a component for AI coding agents, not a desktop app. It helps maintain a measurable reference, reduce design drift, and keep corrections grounded in observed evidence.

Development prototype **0.5.0**. Private repository; public release and license review pending.

## Implemented components

| Component | Current capability |
|---|---|
| Drift Ledger | Tracks regressions and corrected discrepancies between captures |
| Fidelity Core | Structured state, element, geometry, style and behavioral-check comparison |
| Pixel Intelligence | PNG/RGBA comparison, changed regions and configurable tolerances |
| Motion Intelligence | Duration and sampled scalar animation-curve comparison |
| Behavior Mapping | Observed transition comparison; unknown states fail |
| Director | Prioritized differences, iteration and stall budgets |
| Session | Reference SHA-256 check, local history, structured completion gate |
| Evidence Graph | Observed/inferred/unknown claims with sources and dependencies |
| Binary Metadata | Bounded read-only ELF, Mach-O and PE header inspection |
| Architecture | Import static Ghidra function inventory and call graph |
| Browser adapter | Localhost UI capture, computed styles, screenshot and explicit action sequences |
| macOS adapter | Read-only accessibility window tree, geometry and opt-in single-window screenshot |
| Multi-modal audit | Requires all chosen reports; missing modalities fail |
| Agent integrations | MCP server, skill and opt-in client examples |

REX provides opt-in wrappers for installed Ghidra, JADX and ILSpy engines; live engine acceptance is pending. It does not discover all states, infer complete architecture, capture native animation traces automatically, or repair code itself. Capture adapters and MCP are not yet end-to-end tested. An observed match is not a guarantee of complete equivalence.

## Quick start

Node.js 20+.

```sh
npm test
node src/cli.js --help
node src/cli.js compare examples/reference.json examples/target.json
node src/cli.js session-init .rex-session examples/reference.json
node src/cli.js session-check .rex-session examples/target.json
```

The example intentionally fails the gate. Reference files are written exclusively, with read-only permissions and a digest; this detects accidental changes, not malicious edits to both the baseline and manifest. Session evaluation uses an exclusive lock and atomic file replacement. Each explicit CLI session-check records a correction attempt, even when the target is unchanged; passive hook checks are deduplicated. Invalid or inconsistent history is rejected.

Optional dependencies: `npm install`; for browser capture, `npx playwright install chromium`. Run `node src/cli.js capture-web examples/web-capture.json output` against your authorized disposable 127.0.0.1 HTTP fixture (review approved:true and selectors first; choose a new output directory). Screenshots may contain visible data; do not publish captures containing personal or confidential information. Use dedicated test accounts and fixtures. Web capture does not automatically explore all states. The capture restricts HTTP requests to same-origin GET/HEAD, blocks WebSockets, isolates states and checks snapshot stability, but is not a hostile-code sandbox.

For macOS, compile and run the helper from an authorized Mac:

```sh
swiftc native/macos/capture.swift -o rex-ax
./rex-ax <authorized-app-pid> > snapshot.json
```

Grant Accessibility permission explicitly. The helper only reads the first accessible window and uses tree-path IDs; different hierarchies may require manual mapping. Optional single-window screenshot: compile native/macos/windows.swift with swiftc, run the resulting helper for the explicitly selected app PID, then use `node src/screen-cli.js <authorized-window-id> <new-output.png>`. Screen Recording permission must be granted explicitly; this has not been tested on macOS. No dynamic binary instrumentation is implemented.

Import static architecture reports using [Ghidra integration](integrations/ghidra/README.md). For real-runtime test instructions see [verification](docs/verification.md).

Other commands: `pixels` compares two PNGs; `motion` compares arrays of {t,value} samples; `behavior` compares arrays of {id,from,action,to,status} observations; `inspect` reads a binary header; `evidence` checks claim records; `audit` aggregates explicitly required reports. See [formats](docs/formats.md).

## Agent integration

Read [SKILL.md](SKILL.md) and [integrations](integrations/README.md). The optional MCP server provides 26 default tools over stdio, with three additional persistent mission tools and two additional remote tools when explicitly configured. Catalog/dispatch tests pass; actual SDK transport and client acceptance remain open. It does not launch arbitrary commands. The opt-in Stop hook consumes a local snapshot and does not independently recapture it.

For the current release gates and recorded evidence, see the [completion checklist](docs/completion-checklist.md). For reproducible operator acceptance, see [final acceptance](docs/final-acceptance.md).

## Development priorities

1. Verify Node test suite, MCP handshake and client configs in a real runtime.
2. Test web capture against a deterministic fixture and compile/test Swift on macOS.
3. Validate native screenshot capture, implement motion sample capture, and improve semantic identity mapping.
4. Implement repeatable state exploration and validate static Ghidra report exports.
5. Integrate all evidence into the persistent session, add regression history and benchmark quality.
6. Prepare licensing, contribution guide and public release.

Use REX for applications and systems you own or have permission to analyze. Respect licenses and access controls. No guarantees of full reconstruction, automatic repair, or exact equivalence.

## Reference Contract (experimental)

The [Reference Contract](docs/reference-contract.md) fixes explicit required scenarios and computes pass/fail from supplied observations instead of accepting agent-provided pass flags. Missing evidence is a failing check. Try `node src/contract-cli.js examples/contract-reference.json examples/contract-target.json`. This is not yet integrated into the session hook.

## Drift Ledger

Run `node src/cli.js drift reference.json previous.json current.json` or use `rex_drift`. Preserve your approved reference and compare successive measured target captures; missing observations must not be treated as fixed.

The unified CLI also supports `contract reference.json target.json`; missing required scenarios fail. See [competitive roadmap](docs/competitive-roadmap.md).

## Universal provider and IO layer

`node src/cli.js providers examples/target-descriptor.json` returns a routing plan with explicit implemented, experimental and planned states. It does not execute or install providers. `node src/cli.js io examples/cli-reference.json examples/cli-target.json` checks supplied input/output observations; `io` is also a reference-contract modality. Supports fixtures for CLI tools, owned APIs, file compatibility and simulations. See [providers](docs/providers.md).

Identify an authorized local artifact by signature and SHA-256 with `node src/cli.js artifact /path/to/file`. See [artifact identification](docs/artifact.md). No automatic execution or extraction is performed.

## Ghidra provider

The Ghidra adapter now supports digest-checked report queries, bounded function rankings and focused callers/callees via `rex_ghidra` or `node src/ghidra-cli.js report.json original-binary`. See [Ghidra integration](integrations/ghidra/README.md). Real Ghidra validation is pending; provider remains experimental.

## Minimal installation and remote report mode

The core CLI uses Node.js built-ins; install only the MCP SDK using `npm install --omit=optional` for the agent interface. The opt-in remote report server/client provides API-key authenticated Ghidra report retrieval without local Ghidra installation. No binaries are uploaded; no remote analyzer jobs are launched. See [remote provider setup](docs/remote.md). No hosted endpoint is deployed.

## Autonomous Explorer (planner)

`rex_explore` and `node src/cli.js explore examples/exploration.json` compute a bounded exploration frontier and replay paths from observed state transitions. Actual automatic application discovery is not yet implemented. See [exploration model](docs/explorer.md).

## Correction Director

`rex_correction` prioritizes missing evidence and regressions across all Reference Contract modalities. It provides a bounded task plan, not an automatic source-code editor. See [correction planning](docs/correction.md).

## Design DNA

`rex_design_profile` and `rex_design_diff` summarize and compare measured colors, typography, spacing, radius, material and other tokens by role. The browser explorer is an experimental local fixture adapter; real execution remains unvalidated. See [Design DNA](docs/design.md) and [Explorer](docs/explorer.md).

## Deep Intelligence — evidence fusion

`rex_fuse` or `node src/cli.js fuse examples/fusion.json` combines caller-supplied artifact-scoped observations, preserves conflicts, and identifies unresolved required claims. It does not independently verify sources or invoke external providers. See [evidence fusion](docs/fusion.md).

## Persistent mission

Use `mission-init`, `mission-step` and `mission-status` to keep an approved reference contract, optional evidence requirements and finite exploration scope fixed across attempts. See [mission workflow](docs/mission.md). The MCP planning tool is stateless and does not perform file writes or agent actions.

## Runtime Intelligence — trusted fixtures

`capture-runtime` records actual output bytes and exit status for explicitly approved trusted local programs, with a fixed executable digest and bounded direct-process execution. Output feeds the IO comparator and Reference Contract. It is not a sandbox or an agent-exposed execution tool. See [runtime setup](docs/runtime.md).

`runtime-contract` converts captured fixture results to a Reference Contract with platform, architecture and environment included in compared inputs. An end-to-end test exercises actual runtime capture, mission persistence, correction and regression detection.

## Built-in ELF structural analysis

`inspect-elf` provides bounded read-only section metadata and an exact file digest without external dependencies. See [ELF provider](docs/elf.md). LIEF remains planned; this is an independent lightweight provider, not full decompilation.

## Built-in Mach-O provider

`inspect-macho` reads thin Apple binary structure, segment and section metadata and selected library names without external analyzers. See [Mach-O scope and verification](docs/macho.md).

## Unified native analysis

`inspect-native` dispatches ELF, PE and thin/universal Mach-O from bytes. See [native structural analysis](docs/native.md). PE imports/exports, managed code and decompilation are not implemented.

The opt-in remote native provider now performs actual bounded static parsing of operator-staged ELF, PE and Mach-O files on request. It does not execute binaries or support uploads. See [remote setup](docs/remote.md).

## Setup diagnostics

`doctor` checks entrypoints and dependency resolution. `prepare-agent` generates configuration fragments for Claude Code, Codex or Cursor without modifying existing agent settings. See [integration instructions](integrations/README.md). This is not yet a universal one-command installer.

## Package intelligence

`inspect-package` inventories Electron ASAR and ZIP/APK containers without extraction. See [scope and testing](docs/packages.md). Full Electron and Android decompilation remains unimplemented.

## AutoGoal — adaptive completion

`compile-goal` generates target-dependent completion criteria and a mission draft from a reference inventory. `next-iteration` generates a fresh directive from persisted observations. Completion is measured, not a textual promise. See [AutoGoal](docs/auto-goal.md).

An experimental opt-in Claude Code Stop hook uses AutoGoal's persisted iteration directives, with a one-continuation-per-attempt guard. No real client handshake has been tested. See the adaptive loop setup in [AutoGoal](docs/auto-goal.md).

`capture-goal` builds a CLI mission draft directly from approved runtime fixtures. `capture-mission-step` collects and records new measured IO against an approved mission. See [AutoGoal](docs/auto-goal.md).

`screen-bundle` generates a screen-based goal draft and target observations from paired structured snapshots and RGBA images, with lossless bounded compression. Live capture and exhaustive GUI discovery remain separate.

`exploration-goal` combines screen measurements with declared explorer transitions, stable state fingerprints, and explicit unknown coverage. See [AutoGoal](docs/auto-goal.md).

`discover-web` and `propose-exploration` generate candidate controls and probes for operator review before exploration; no automatic approval. Browser support remains experimental.

Pixel correction tasks now identify measured changed regions and overlapping element candidates when coordinates are compatible. Spatial overlap is a localization hint, not proof of the cause.

Multichannel motion profiles compare sampled position, dimensions and opacity using the existing completion contract. Experimental `capture-motion` seeks a selected finite local web animation. See [scope and tests](docs/motion.md).

`draft-web-mission` and `capture-web-mission-step` connect approved local exploration and visual measurements to a persistent mission with pinned target and capture plan. See [web capture missions](docs/explorer.md). Live browser validation remains pending.
