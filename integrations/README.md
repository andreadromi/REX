# Install into an agent

Run npm install --omit=optional inside REX, then use the appropriate example configuration. Replace the absolute path and merge into your existing config rather than overwriting it. Claude Code: project .mcp.json; Codex: config.toml; Cursor: .cursor/mcp.json. Client versions and exact config paths should be confirmed in their official documentation. Copy SKILL.md into the agent's supported skill directory if desired.

The MCP exposes stateless analysis tools and optional operator-bound persistent mission tools; local capture commands are separate and must be explicitly invoked with authorized inputs.

## Optional Claude Code Stop hook

The example is opt-in. Set REX_SESSION to an initialized local session and REX_TARGET_SNAPSHOT to the latest captured target JSON, then merge the Stop hook into settings. The hook assesses only that supplied snapshot, not the live app or the latest source. It does not capture data or automatically install itself. Record each recapture with the explicit session-check command before each passive hook check and do not bypass user approval. Hook protocol and integrations have not been end-to-end tested. Do not enable the hook for unrelated tasks. It deliberately stops retrying on a stall/budget and avoids repeated Stop-hook blocking.

## Persistent mission MCP (opt-in)

Initialize an approved mission via CLI. At MCP startup, set REX_MISSION_DIR to its absolute path and REX_MISSION_POLICY_HASH to the policyHash returned by mission-init. Default REX_MISSION_MODE is read; explicitly choose write to enable rex_mission_record. The agent cannot choose the mission directory or change its policy through these tools. Read rex_mission_status first, then submit measured observations with the current expectedAttempt. A stale attempt is rejected under the session lock. The selected directory must remain private and trusted. No tool executes programs or proves that submitted observations are authentic. Handler tests passed in Node.js; MCP transport and real client compatibility still await testing.

## Generate a configuration fragment

`node src/cli.js doctor` reports entrypoints and dependency resolution, not client connectivity. `node src/cli.js prepare-agent claude-code ./rex-agent-config` generates a configuration fragment with absolute Node/REX paths and a skill in a new output directory. Substitute `codex` or `cursor`. It refuses existing output directories and never edits real client configurations. Review and merge manually. MCP SDK installation is still required for MCP use; exact client compatibility remains unvalidated. Five Node.js tests passed for generation, safe output, and diagnostics.

## Optional adaptive AutoGoal loop

See [AutoGoal and Stop-hook setup](../docs/auto-goal.md). Use the experimental auto-loop settings instead of the legacy snapshot hook. Opt-in only; one continuation per recorded attempt; cancellation, stalls and budget exhaustion are incomplete stops, never success. Actual Claude Code compatibility has not been verified.

## Project-only installation (experimental)

After installing REX's MCP dependency with `npm install --omit=optional`, run `rex plan-agent-install claude-code /absolute/project` for a read-only preview and `rex install-agent claude-code /absolute/project` to write configuration and skill into that existing trusted project. Substitute codex or cursor. Project layouts: Claude Code `.mcp.json` and `.claude/skills/rex-fidelity/SKILL.md`; Cursor `.cursor/mcp.json` and `.cursor/skills/rex-fidelity/SKILL.md`; Codex `.codex/config.toml` and `.agents/skills/rex-fidelity/SKILL.md`. See official docs at https://code.claude.com/docs/en/mcp, https://code.claude.com/docs/en/skills, https://cursor.com/help/customization/mcp, https://cursor.com/docs/skills and https://developers.openai.com/api/reference/cli. No existing config/skill file is merged or overwritten, global config is untouched, and no hook, trust setting, or permissions are enabled. Existing files require a manual merge using the plan or prepare-agent. Non-directory and symlink ancestors are refused; the project must be trusted and not concurrently modified (no adversarial filesystem race protection). Partial writes are cleaned up on error on a best-effort basis. Dependency resolution is reported, not installed; client trust and MCP connectivity still require validation. Six new tests passed with actual temporary project files; combined setup suite 11/11 on Node 22.16.0. The CLI wiring and real agent clients have not yet been executed in this run.

## Local MCP smoke test

After installing the SDK, run `rex verify-mcp` to launch the local trusted REX server with a restricted inherited environment (no mission or remote configuration) and check JSON-RPC initialization at protocol 2025-03-26, tool inventory, positive/negative IO comparisons, rejection of missing and unexpected arguments and unknown tools, and recovery after those errors. It has a bounded timeout and output; it is not a full client or permissions check. Run `REX_MCP_PROBE_TEST=1 node --test test/mcp-probe.test.js` to include the actual REX server test when the SDK is installed. Six subprocess tests using synthetic servers passed; the actual REX SDK handshake was skipped because the SDK was unavailable locally. CLI wiring and actual client execution remain unverified.
