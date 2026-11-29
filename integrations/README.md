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
