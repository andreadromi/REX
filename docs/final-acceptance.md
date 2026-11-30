# Final acceptance — operator session

This procedure is a runbook, not evidence that any outstanding gate passed. See [verified acceptance results](acceptance-results.md) for the current baseline. Use a trusted checkout of the repository and disposable owned or authorized fixtures. Do not install globally, alter existing agent configuration, publish the repository, or incur paid charges without operator approval. Record the commit, OS/architecture, Node version, tool versions, exact commands, exit status, passed/failed/skipped counts and sanitized logs for every gate. Stop and investigate failures; a skip is not a pass.

## 1. Dependency and baseline checks

In the trusted repository root with Node 22:

```sh
git rev-parse HEAD
node --version
npm --version
node src/cli.js doctor
npm ci
npm run check
npm audit
```

Review dependency changes and audit findings. The root lockfile is now present; use npm ci for clean installs and review any intentional dependency updates. Installation and auditing require registry access. Do not run a force audit fix. Keep logs free of credentials.

## 2. Real MCP transport and browser

```sh
node src/cli.js verify-mcp
npx playwright install chromium
```

On a POSIX shell, run:

```sh
REX_MCP_PROBE_TEST=1 node --test test/mcp-probe.test.js
REX_WEB_TEST=1 REX_MOTION_BROWSER_TEST=1 REX_WEB_EXPLORER_TEST=1 node --test test/web.integration.test.js test/motion-browser.test.js test/web-explorer.test.js
REX_RUNTIME_NATIVE_TEST=1 node --test test/runtime-native.test.js
```

On PowerShell, set each required variable with $env:NAME = "1" before running the corresponding node command; remove it afterwards. Native runtime checks also need the documented compiler/toolchain. Do not claim the broader browser exploration gate from these tests alone: verify approved state replay using the explorer integration documentation and the relevant integration test. Record actual SDK handshake, invalid argument rejection, recovery, screenshot difference and corrected recapture. Selected real integration tests must run with no failures or skips.

## 3. Actual client and platform acceptance

- Claude Code, Codex and Cursor: follow [project installation](../integrations/README.md), using a new disposable project for each client. Review the read-only plan before writes. Verify discovery, a valid and invalid tool call, an approved correction mission, cancellation and iteration-budget stop. Do not enable hooks or change global trust settings without explicit approval.
- macOS: compile the documented Swift helpers, use an explicitly authorized visible window, verify geometry and screenshot against a known fixture; test invalid geometry.
- Windows: use the documented UIA helper and explicit approved PID/HWND, verify physical-pixel coordinates, controls and matching screenshot; test wrong target rejection.
- Ghidra/JADX/ILSpy: use actual installed engines against owned compiled fixtures, verify expected call edge, pseudocode or generated source inventory as appropriate, plus a deliberate failure. Record exact engine versions and artifact digests.
- Remote: validate an explicitly authorized deployment with TLS certificate verification, authentication, resource limits, missing/invalid artifact and failure handling. Loopback TLS tests alone do not close deployment acceptance.

Use [the completion checklist](completion-checklist.md) and integration-specific documentation for exact prerequisites and scope. A Windows PC cannot establish actual macOS acceptance.

## 4. Benchmark and release

Use fixed, authorized reference/target pairs and a named comparator with equivalent task scope, resource limits and starting inputs. Record scenario coverage, fidelity, iterations, time, interventions and failures, including unfavorable cases. Do not claim superiority before results exist.

Before a new release: audit dependencies and notices, verify clean installation and safe uninstall procedures, review data handling and permissions, and reconcile README claims with actual acceptance evidence. The repository is public under MIT; see the root security and contributing policies. Do not publish private fixture data or make unsupported release claims.

