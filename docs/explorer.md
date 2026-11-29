# Autonomous Explorer — finite-state planning

REX now computes a deterministic frontier of unexplored, explicitly approved actions and shortest known replay paths. Run `node src/cli.js explore examples/exploration.json` or call `rex_explore` through MCP.

The input contains schemaVersion=1, start, states [{id,actions:[{id,approved}]}], transitions [{from,action,status,to?}]. Observed transitions require a known destination; blocked/unknown transitions must not claim one. A transition is indexed by source state and action. State and action IDs must be stable.

The planner uses breadth-first traversal of observed approved edges. It never runs a command, clicks anything or sends data. An agent or a trusted capture adapter must replay the path, measure the next state and submit observations. Unapproved actions, blocked observations and states outside the depth budget remain visible. A finite model that has no actions is not evidence of completeness. No automatic purchases, submissions, changes to accounts or other side effects are authorized by the planner.

A completeWithinApprovedModel result applies only to the supplied finite model, not all possible behavior of the reference. Browser/native discovery and automatic state identification are still separate work. The ten planner cases passed in an isolated JavaScript runtime; actual application integration remains pending.

## Experimental browser execution

`node src/cli.js explore-web examples/web-explore.json` uses optional Playwright to traverse explicitly approved reversible click actions on an isolated 127.0.0.1 test fixture. It restarts a fresh context for each replay, checks visibility probes, blocks cross-origin HTTP and non-GET/HEAD requests, and blocks WebSockets. This is not a sandbox for untrusted apps: even GET requests can have side effects. Use disposable, authorized fixtures only; do not use production sessions or sensitive data. Hidden state and asynchronous changes may be missed. The authorization test passed; the actual browser integration test was blocked by environment navigation policy (ERR_BLOCKED_BY_ADMINISTRATOR). Run `REX_WEB_EXPLORER_TEST=1 node --test test/web-explorer.test.js` in a suitable test environment. Do not bypass environment restrictions. No native explorer is implemented.
