# REX — Reverse Engineering Extended

**An evidence-driven reverse engineering, fidelity and verification engine for AI coding agents.**

REX helps an agent analyze authorized software, plan an independent implementation, measure differences against a fixed reference, and verify corrections rather than relying on a model's assertion of completion.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-blue.svg)](https://nodejs.org)
[![REX checks](https://github.com/andreadromi/REX/actions/workflows/rex-checks.yml/badge.svg)](https://github.com/andreadromi/REX/actions/workflows/rex-checks.yml)
[![Full integration acceptance](https://github.com/andreadromi/REX/actions/workflows/rex-full-acceptance.yml/badge.svg)](https://github.com/andreadromi/REX/actions/workflows/rex-full-acceptance.yml)

**Verified baseline (2026-11-30): 467/467 tests passed, 0 failures, 0 skips.** [Full Linux acceptance run](https://github.com/andreadromi/REX/actions/runs/46410139089) · [Test scope and remaining gates](docs/acceptance-results.md)

## How it works

```text
Claude Code / Codex / Cursor
  Semantic reasoning, planning and source-code changes
                    ↕ MCP (one REX endpoint)
REX — orchestration and measurable verification
  AutoGoal · Evidence Fusion · Reference Contracts
  Drift Ledger · Correction Director · Persistent Missions
                    ↕ optional internal MCP connection
REA — specialist acquisition and analysis
  Binary analysis · debugging · browser · Android · firmware
```

The coding agent contributes semantic reasoning and implementation. REX provides deterministic planning, evidence validation, correction priorities and completion gates. Optional REA capabilities are discovered and invoked through REX, not registered as hundreds of separate agent tools. The agent still coordinates parts of the workflow; REX is not a standalone language model or a fully autonomous application-reconstruction system.

## Install

Requires Node.js 20 or newer (Node 22 recommended for full acceptance). REA is optional and must be installed separately if needed.

In your coding agent, ask:

> Install or update REX from https://github.com/andreadromi/REX using the latest main branch. Install dependencies with npm ci, update its skill, and register the REX MCP entrypoint. Preserve unrelated agent settings. Verify the MCP connection.

Or install manually:

```sh
git clone https://github.com/andreadromi/REX.git
cd REX
npm ci
node src/cli.js doctor
node src/cli.js verify-mcp
node src/cli.js plan-agent-install claude-code /absolute/path/to/project
node src/cli.js install-agent claude-code /absolute/path/to/project
```

Review the installation plan first. The installer refuses to overwrite existing project files; merge the generated REX settings manually when necessary.

| Agent | Project MCP config | Skill |
|---|---|---|
| Claude Code | `.mcp.json` | `.claude/skills/rex-fidelity/SKILL.md` |
| Cursor | `.cursor/mcp.json` | `.cursor/skills/rex-fidelity/SKILL.md` |
| Codex | `.codex/config.toml` | `.agents/skills/rex-fidelity/SKILL.md` |

Use the matching agent name (`claude-code`, `cursor`, or `codex`). See [agent integration documentation](integrations/README.md).

### Update an existing installation

From the trusted REX checkout:

```sh
git status
git pull --ff-only
npm ci
npm run check
node src/cli.js verify-mcp
```

Refresh the installed copy of [SKILL.md](SKILL.md), review the MCP configuration and restart the agent. Preserve local changes and unrelated servers.

### Optional REA integration

Register only REX for the combined REX/REA engine. Do not point the REX MCP entrypoint at REA or register a redundant standalone REA server.

Example Claude Code / Cursor MCP JSON fragment (merge into existing settings; replace the paths and command with your actual installation):

```json
{
  "mcpServers": {
    "rex": {
      "command": "node",
      "args": ["/absolute/path/to/REX/src/mcp.js"],
      "env": {
        "REX_REA_COMMAND": "/absolute/path/to/rea",
        "REX_REA_ARGS": "[\"mcp\"]"
      }
    }
  }
}
```

If REA is launched through Node instead, set `REX_REA_COMMAND` to the Node executable and `REX_REA_ARGS` to a JSON array containing its MCP entrypoint path. For Codex, use the corresponding `[mcp_servers.rex.env]` configuration.

After restarting, call `rex_engine_status` and confirm that the engine is REX, the REA provider is connected, and the core catalog remains present. The default catalog has **26 core tools**, plus **3 unified REA tools** when configured. Persistent mission and remote tools are optional additions.

| Unified tool | Purpose |
|---|---|
| `rex_engine_status` | Verify engine and provider availability |
| `rex_analysis_discover` | Search provider capabilities and inspect exact input schemas |
| `rex_analysis_call` | Invoke an authorized provider capability and preserve its response and evidence metadata |

The number of available REA capabilities depends on the installed provider version. The project operator reported 263 discovered REA tools and a successful bundle-resource analysis on macOS; that is a local smoke test, not validation of all provider tools.

## Capabilities

| Area | What REX provides |
|---|---|
| Binary inspection | ELF, Mach-O, PE, universal Mach-O slices, artifact SHA-256, signatures and dependency graphs |
| Deep analysis | Ghidra report integration, selected-function evidence and optional REA tools |
| UI and design | Structured snapshots, pixel comparisons, Design DNA, browser capture and motion profiles |
| Behavioral fidelity | Observed state transitions and input/output comparisons |
| Evidence | Provenance, inferred/observed/unknown states, conflicts and missing evidence |
| Missions | Approved reference contracts, persistent state, iteration limits, cancellation and correction priorities |
| Exploration | Bounded discovery/replay planning for approved scenarios |

A provider response digest identifies the returned result, not the truth of its contents or the identity of the artifact. Independent measurements are required before a claim can count as verified.

## Example workflow

For software you own or are authorized to analyze and reimplement, ask your coding agent:

> Use REX to analyze this authorized artifact and guide an independent implementation. Establish a measured reference and request approval of the scope. Use REA where appropriate, track evidence, correct measured differences and verify each iteration. Report missing evidence and never claim unmeasured equivalence.

The workflow is: identify the artifact → collect reference evidence → compile and approve goals → implement independently → recapture and compare → correct regressions → evaluate the completion gate.

A DMG is a container, not a guarantee of analyzable source code. Mount or extract it only with appropriate authorization and review; REX does not promise automatic DMG extraction, full decompilation or exact reconstruction.

## Quick start (CLI)

```sh
node src/cli.js --help
node src/cli.js artifact /path/to/authorized-artifact
node src/cli.js inspect-native /path/to/authorized-binary
node src/cli.js compare examples/reference.json examples/target.json
node src/cli.js providers examples/target-descriptor.json
npm test
```

The reference/target example intentionally contains differences. See [mission workflow](docs/mission.md), [AutoGoal](docs/auto-goal.md), [evidence fusion](docs/fusion.md), and [reference contracts](docs/reference-contract.md).

## Verification status

| Area | Evidence / status |
|---|---|
| Automated suite | **467 passed, 0 failed, 0 skipped** on Ubuntu 24.04 / Node 22 |
| Standard CI | Node 20 and 22 passed with MCP probe enabled (optional integrations skipped) |
| Core and missions | Automated fixture and scoped runtime verification passed |
| MCP transport | Real SDK handshake, positive/negative calls and recovery passed |
| Unified REA bridge | Real stdio test with a fixture provider passed; operator also reported local live REA smoke test |
| Browser, pixels, motion and exploration | Real Chromium integration tests passed on Linux fixtures |
| ELF, Mach-O, PE, ZIP, native runtime and TLS | Real fixture integration tests passed on Linux |
| Ghidra | Real headless Ghidra 11.3.2 fixture and known call edge passed |
| Native macOS / Windows UI | Actual platform acceptance remains open |
| JADX / ILSpy | Live engine acceptance remains open |
| Remote production deployment | Not established by loopback TLS tests |
| Full app reconstruction and competitive benchmark | End-to-end evidence pending |

The full acceptance job explicitly fails on skipped tests. The default local suite may skip opt-in integration tests when their environment variables or prerequisites are absent. See [full acceptance results](docs/acceptance-results.md) and the [reproduction workflow](.github/workflows/rex-full-acceptance.yml).

## Limitations and responsible use

- Use REX only on software, devices and systems you own or are authorized to analyze. Respect licenses, privacy, access controls and agent permissions.
- An agreed measured scope is not exhaustive equivalence. Missing observations are not passes.
- External analyzers, capture adapters and REA require their own installation, permissions and validation.
- REX does not independently authenticate all provider observations, replace a coding agent, or act as a hostile-code sandbox.
- Fat Mach-O magic can overlap with Java class magic; use appropriate slice inspection. Thin structure parsers do not accept universal binaries directly.
- Some operations use path-based APIs; consult the relevant [technical documentation](docs/verification.md).

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md). Changes should include regression tests and preserve approved baselines, explicit scope and truthful completion gates.

## License

[MIT](LICENSE).
