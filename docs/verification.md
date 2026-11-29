# Verification

Core, intelligence and audit pure logic cases were exercised during development (32 cases), plus two architecture checks. The committed Node test suite has not been run in a Node runtime yet. Session, web, PNG, MCP and macOS/Ghidra integration still need actual execution. No public benchmark or comparison against another tool has been established.

```sh
npm install
npm run check
npx playwright install chromium
REX_WEB_TEST=1 npm test
```

The browser test starts a local ephemeral server and captures a two-state test fixture. It is opt-in. Native macOS and Ghidra validation require their respective environments.

Architecture importer: `node src/architecture-cli.js exported.json`. See [Ghidra integration](../integrations/ghidra/README.md). This report describes static observed call relationships only.

Do not interpret a passing comparison as proof of complete equivalence. The current audit combines caller-provided reports and does not authenticate their provenance. Full automatic exploration, native visual/motion capture, tool-driven code correction and validated hook enforcement remain development work.
