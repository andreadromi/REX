# REX — Reverse Engineering Extended

**An agent-native evidence and fidelity engine.** REX is a component for AI coding agents, not a desktop app. It helps maintain a measurable reference, reduce design drift, and keep corrections grounded in observed evidence.

Development prototype **0.2.1**. Private repository; public release and license review pending.

## Implemented components

| Component | Current capability |
|---|---|
| Drift Ledger | Classifies resolved, regressed, worsened, newly observed and obscured discrepancies between successive captures |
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

The core does not automatically decompile binaries, discover all states, infer complete architecture, capture native animation traces automatically, or repair code itself. Capture adapters and MCP are not yet end-to-end tested. An observed match is not a guarantee of complete equivalence.

## Quick start

Node.js 20+.

```sh
npm test
node src/cli.js --help
node src/cli.js compare examples/reference.json examples/target.json
node src/cli.js session-init .rex-session examples/reference.json
node src/cli.js session-check .rex-session examples/target.json
```

The example intentionally fails the gate. Reference files are written exclusively, with read-only permissions and a digest; this detects accidental changes, not malicious edits to both the baseline and manifest. Explicit evaluation attempts consume budget even when measurements are unchanged. Passive inspection does not count or certify unrecorded snapshots. Session evaluation uses an exclusive lock and atomic file replacement. Each explicit CLI session-check records a correction attempt, even when the target is unchanged; passive hook checks are deduplicated. Invalid or inconsistent history is rejected.

Optional dependencies: `npm install`; for browser capture, `npx playwright install chromium`. Run `node src/cli.js capture-web examples/web-capture.json output` against your authorized localhost app (adjust selectors first). Screenshots may contain visible data; do not publish captures containing personal or confidential information. Use dedicated test accounts and fixtures. Web capture does not automatically explore all states. It blocks cross-origin HTTP requests but is not a hostile-code sandbox.

For macOS, compile and run the helper from an authorized Mac:

```sh
swiftc native/macos/capture.swift -o rex-ax
./rex-ax <authorized-app-pid> > snapshot.json
```

Grant Accessibility permission explicitly. The helper only reads the first accessible window and uses tree-path IDs; different hierarchies may require manual mapping. Optional single-window screenshot: compile native/macos/windows.swift with swiftc, run the resulting helper for the explicitly selected app PID, then use `node src/screen-cli.js <authorized-window-id> <new-output.png>`. Screen Recording permission must be granted explicitly; this has not been tested on macOS. No dynamic binary instrumentation is implemented.

Import static architecture reports using [Ghidra integration](integrations/ghidra/README.md). For real-runtime test instructions see [verification](docs/verification.md).

Other commands: `pixels` compares two PNGs; `motion` compares arrays of {t,value} samples; `behavior` compares arrays of {id,from,action,to,status} observations; `inspect` reads a binary header; `evidence` checks claim records; `audit` aggregates explicitly required reports. See [formats](docs/formats.md).

## Agent integration

Read [SKILL.md](SKILL.md) and [integrations](integrations/README.md). The optional MCP server provides eight pure tools over stdio. It does not launch arbitrary commands. The opt-in Stop hook consumes a local snapshot and does not independently recapture it.

## Development priorities

1. Verify Node test suite, MCP handshake and client configs in a real runtime.
2. Test web capture against a deterministic fixture and compile/test Swift on macOS.
3. Validate native screenshot capture, implement motion sample capture, and improve semantic identity mapping.
4. Implement repeatable state exploration and validate static Ghidra report exports.
5. Integrate all evidence into the persistent session, add regression history and benchmark quality.
6. Prepare licensing, contribution guide and public release.

Use REX for applications and systems you own or have permission to analyze. Respect licenses and access controls. No guarantees of full reconstruction, automatic repair, or exact equivalence.

## Drift Ledger — prevent correction regressions

```sh
node src/cli.js drift examples/reference.json previous.json current.json
```

Or use `rex_drift` via MCP. Comparing counts alone misses a correction that fixes one issue but introduces another. Drift Ledger identifies individual discrepancies and prioritizes regressions. Missing states or elements cannot silently turn their previous issues into verified fixes. It compares structured observations, not arbitrary application internals, and does not automatically recapture or repair code. Preserve a verified target capture before making changes, recapture using the same procedure, then compare. 
