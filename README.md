# REX — Reverse Engineering Extended

**The first agent-native reverse engineering and fidelity engine.** REX combines deep binary analysis with measurable evidence tracking. It works as an MCP server inside AI coding agents — give it a binary, and it decompiles, traces, compares, and proves what changed.

With optional [REA](https://github.com/anthropics/rea) integration, REX gains 200+ reverse engineering tools: Frida instrumentation, GDB debugging, browser automation, Android analysis, firmware extraction, and more — all wrapped with fidelity tracking and evidence chains.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/node-20%2B-green.svg)](https://nodejs.org)
[![Tests: 463](https://img.shields.io/badge/tests-446%20pass%20%2F%2017%20skip-blue.svg)](#test-coverage)

## Install

Paste this into your AI agent (Claude Code, Cursor, or Codex):

> Install REX from https://github.com/andreadromi/REX

Done. The agent clones the repo, installs dependencies, and registers REX as an MCP server. REX tools appear automatically.

**Requirements:** Node.js 20+

<details>
<summary>Manual install</summary>

```sh
git clone https://github.com/andreadromi/REX.git
cd REX
npm install
node src/cli.js install-agent claude-code /absolute/path/to/your/project
```

| Agent | MCP config | Skill file |
|---|---|---|
| Claude Code | `.mcp.json` | `.claude/skills/rex-fidelity/SKILL.md` |
| Cursor | `.cursor/mcp.json` | `.cursor/skills/rex-fidelity/SKILL.md` |
| Codex | `.codex/config.toml` | `.agents/skills/rex-fidelity/SKILL.md` |

</details>

## What REX does

REX gives your AI agent the ability to **reverse engineer, compare, and verify** software artifacts with hard evidence.

### Core engine — fidelity tracking
- **Compare** structured UI snapshots, detect every changed element
- **Drift detection** between successive captures — catch regressions early
- **Evidence graph** with observed/inferred/unknown claims and provenance
- **Missions** with persistent state, iteration budgets, and stall detection
- **Reference contracts** that fail on missing evidence, not agent promises

### Binary analysis — built-in
- **ELF, Mach-O, PE** header inspection with SHA-256 artifact digests
- **Universal Mach-O** slice validation and per-architecture metadata
- **Dependency graphs** from ELF SONAME declarations
- **Ghidra integration** for static function inventory and call graph
- **Signature identification** for 14+ formats (ELF, Mach-O, PE, DEX, ZIP, WASM, PDF, SQLite, PNG...)

### REA integration — 200+ reverse engineering tools
When REA is configured, REX exposes its full toolkit with fidelity tracking on top:

| Category | Capabilities |
|---|---|
| Binary analysis | Decompilation, call graphs, architecture mapping, function matching |
| Dynamic analysis | Frida instrumentation, GDB debugging, Rizin sessions |
| Android | ADB device control, APK inspection, class/method analysis, JEB decompilation |
| Web | Browser automation, JavaScript analysis, Electron fuse inspection |
| Managed code | .NET/JVM inspection, IL2CPP metadata, native boundary verification |
| Firmware | UEFI extraction, device tree inspection, firmware region analysis |
| Network | Packet capture analysis, PCAP inspection, signal decoding |
| Build capture | Build environment recording, measurement, evidence export |

Every REA tool call is wrapped with evidence metadata — digest, timing, provenance — so the full analysis chain is tracked and verifiable.

<details>
<summary>Enable REA integration</summary>

Set `REX_REA_COMMAND` to point to your REA MCP server:

```sh
export REX_REA_COMMAND="node"
export REX_REA_ARGS='["/path/to/rea/src/mcp.js"]'
```

Register only REX as the agent MCP server. In Claude Code or Cursor, configure the REX entry in your project MCP JSON (substitute your actual absolute paths; merge existing unrelated servers):

```json
{
  "mcpServers": {
    "rex": {
      "command": "node",
      "args": ["/absolute/path/to/REX/src/mcp.js"],
      "env": {
        "REX_REA_COMMAND": "node",
        "REX_REA_ARGS": "[\"/absolute/path/to/REA/src/mcp.js\"]"
      }
    }
  }
}
```

Remove only the standalone REA registration from the same agent configuration if you want one engine. Restart the agent, then call `rex_engine_status` and check `coreTools` and `providerToolCount`. For Codex, set the same two variables in `[mcp_servers.rex.env]`. Do not replace the REX MCP command with REA's entrypoint.

 REA is launched internally on demand, and its capabilities are discovered through `rex_analysis_discover` and invoked through `rex_analysis_call`. Begin with `rex_engine_status`. Core REX tools remain visible regardless of REA availability. Provider output is evidence input, not an automatic fidelity pass.

</details>

### UI and design
- **Pixel comparison** with configurable tolerances and changed-region detection
- **Motion intelligence** for animation curve comparison
- **Behavior mapping** for state transition verification
- **Design DNA** — measured color, typography, spacing, radius tokens by role
- **Browser capture** with Playwright (experimental)
- **macOS accessibility** window tree and screenshot capture

### Agent workflow
- **26 core MCP tools** + mission tools + remote tools + unified analysis tools
- **Persistent missions** that survive across agent sessions
- **AutoGoal** generates completion criteria from reference inventory
- **Correction director** prioritizes regressions and missing evidence
- **Autonomous explorer** plans state discovery from observed transitions

## Project status

| Area | Status |
|---|---|
| Core engine (compare, drift, evidence, fusion) | Stable |
| Persistent missions (init, step, status, loop) | Stable |
| Binary inspection (ELF, Mach-O, PE, signatures) | Stable |
| MCP server (26+ tools, stdio transport) | Stable |
| Agent installation (Claude Code, Cursor, Codex) | Stable |
| REA integration (200+ tools via bridge) | Experimental |
| Browser capture (Playwright) | Experimental |
| macOS AX adapter | Experimental |
| Ghidra/JADX/ILSpy wrappers | Experimental |
| Test suite | **463 baseline tests, 0 fail** |

## Quick start

```sh
npm test                                           # run the current test suite
node src/cli.js --help                             # list commands
node src/cli.js inspect /path/to/binary            # inspect any binary
node src/cli.js compare ref.json target.json       # compare snapshots
node src/cli.js providers descriptor.json           # route to providers
```

## Test coverage

Historical baseline (before the unified REA refactor):

463 tests, 446 pass, 0 fail, 17 skipped (skipped require optional deps: Playwright, pngjs).

| Test file | Scope |
|---|---|
| core.test.js | Structured comparison, element/geometry/style checks |
| fusion.test.js | Evidence fusion, conflicts, inference |
| decompiled.test.js | Decompiled function validation |
| decompile-evidence.test.js | Evidence generation, claim IDs, digest validation |
| mission.test.js | Mission lifecycle, regression, integrity, cancellation |
| loop.test.js | Iteration decisions, prompt generation, policy hash |
| signatures.test.js | 14 binary format identification, edge cases |
| goal-scope.test.js | Goal validation, modality matching |
| report-server.test.js | HTTP config, auth, health, native provider |
| install-agent.test.js | Agent install for 3 platforms, conflict/symlink safety |
| rea-bridge.test.js | REA connection, validation, disconnect safety |
| rea-tools.test.js | Tool discovery, graceful fallback |
| rea-providers.test.js | REA provider routing, passthrough validation |

## Real-world validation

Tested on CleanMyMac 5 (macOS, Mach-O universal, 13.5MB, x86_64 + arm64):
- Binary identification, SHA-256 digest, architecture metadata
- Mach-O structure parsing (5 segments, 64-bit arm64)
- MCP server handshake, tool invocation, full mission lifecycle
- Provider routing (4 providers matched)

## Architecture

```
AI Agent (Claude Code / Cursor / Codex)
    |
    | MCP (stdio)
    v
REX MCP Server ──── 26 core tools (compare, drift, evidence, mission...)
    |                 + mission tools (status, record, iterate)
    |                 + remote tools (ghidra, native — when configured)
    |                 + 3 unified analysis tools (200+ potential provider capabilities)
    |
    | MCP (stdio)
    v
REA MCP Server ──── Frida, GDB, Rizin, browser, ADB, decompilers...
```

REX orchestrates. REA provides deep analysis. Every tool call generates tracked evidence.

## Contributing

PRs welcome. Run `npm test` before submitting — all enabled tests must pass.

```sh
git clone https://github.com/andreadromi/REX.git
cd REX
npm install
npm test
```

## Known issues

1. **Universal Mach-O ambiguity**: Fat binaries with `0xCAFEBABE` magic reported as ambiguous (shared with Java class). Use `lipo -thin <arch>` for unambiguous identification.
2. **Structure parsers reject universal binaries**: `machoStructure` only handles thin Mach-O. Use `inspectArtifact` for fat binaries.
3. **Path-based APIs**: `inspectMacho`/`inspectNative` accept file paths, not Buffers. Lower-level `machoStructure`/`peStructure` accept `Uint8Array`.
4. **Optional deps for full test suite**: 17 tests skip without Playwright and pngjs.
5. **Ghidra/JADX/ILSpy**: Provider routing lists them but runtime validation pending.
6. **REA bridge**: Requires REA installed separately. Actual provider schemas are returned by discovery and passed through to REA. Real REA end-to-end acceptance remains required.

## License

[MIT](LICENSE)
