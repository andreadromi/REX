# Verification

The 34 existing synchronous logic tests passed again against the updated code in an isolated JavaScript runtime. Eight session and regression tests also passed in Node.js 22.16.0, including a 15,000-node evidence graph, extreme motion values, baseline integrity, stale history and explicit retry limits. The full Node test suite, browser/PNG, MCP and macOS/Ghidra integrations still need actual execution. No public benchmark or comparison against another tool has been established.

```sh
npm install
npm run check
npx playwright install chromium
REX_WEB_TEST=1 npm test
```

The browser test starts a local ephemeral server and captures a two-state test fixture. It is opt-in. Native macOS and Ghidra validation require their respective environments.

Architecture importer: `node src/architecture-cli.js exported.json`. See [Ghidra integration](../integrations/ghidra/README.md). This report describes static observed call relationships only.

Do not interpret a passing comparison as proof of complete equivalence. The current audit combines caller-provided reports and does not authenticate their provenance. Full automatic exploration, native visual/motion capture, tool-driven code correction and validated hook enforcement remain development work.

Eight additional contract logic tests passed in an isolated JavaScript runtime. Contract CLI and MCP execution still require end-to-end verification.
