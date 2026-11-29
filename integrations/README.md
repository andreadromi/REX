# Install into an agent

Run npm install inside REX, then use the appropriate example configuration. Replace the absolute path and merge into your existing config rather than overwriting it. Claude Code: project .mcp.json; Codex: config.toml; Cursor: .cursor/mcp.json. Client versions and exact config paths should be confirmed in their official documentation. Copy SKILL.md into the agent's supported skill directory if desired.

The MCP exposes eleven pure tools; local capture commands are separate and must be explicitly invoked with authorized inputs.

## Optional Claude Code Stop hook

The example is opt-in. Set REX_SESSION to an initialized local session and REX_TARGET_SNAPSHOT to the latest captured target JSON, then merge the Stop hook into settings. The hook assesses only that supplied snapshot, not the live app or the latest source. It does not capture data or automatically install itself. Record each recapture with the explicit session-check command before each passive hook check and do not bypass user approval. Hook protocol and integrations have not been end-to-end tested. Do not enable the hook for unrelated tasks. It deliberately stops retrying on a stall/budget and avoids repeated Stop-hook blocking.
