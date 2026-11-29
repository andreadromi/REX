# Minimal client and remote providers (experimental)

The core CLI runs on Node.js 20+ without installing an analyzer or npm dependencies. Install the MCP SDK for agent integration with `npm install --omit=optional`. Browser and PNG dependencies are optional.

The first remote provider is a read-only Ghidra **report** endpoint. It does not run remote analysis jobs, upload binaries, execute commands, or provide a hosted REX service. Authorized operators generate and stage reports from Ghidra in advance, named <sha256>.json. Matching digest labels are checked but do not authenticate how a report was generated.

## Self-hosted report endpoint

Generate a strong random API key (at least 32 random bytes, encoded in hex), put it in REX_SERVER_KEY using your secret manager, and keep the report directory private. Start `node src/report-server-cli.js /path/to/reports`. It binds only to 127.0.0.1. For remote access, place it behind a trusted HTTPS reverse proxy with TLS, access restrictions, request/rate/concurrency limits and safe logging; never log bearer tokens. This prototype has one key for the entire report directory and is not multi-tenant. Do not expose it directly to the public internet.

## Client

Copy examples/remote-config.json to a private configuration, set the trusted HTTPS origin and reference the key's environment-variable name (REX_REMOTE_KEY). Do not put the key in JSON, prompts, repository or shell history.

```sh
node src/cli.js remote-check /path/to/config.json
node src/cli.js remote-ghidra /path/to/config.json /path/to/authorized-original
```

Only the local file digest is sent, not its bytes. The server returns a report for that digest; the client validates it and produces a bounded result. The API key authorizes access to every staged report in this single-tenant instance. Endpoint paths are fixed. Redirects are disallowed, and responses and timeouts are bounded. No automatic fallback or upload occurs. HTTP is only for explicit loopback testing.

For optional remote MCP access, set REX_REMOTE_CONFIG to the trusted config file when launching the existing MCP server. The server registers rex_remote_ghidra only when that setting exists; the agent supplies a digest, not a URL, key, or file path. This sends the requested digest to the configured server; enable only if authorized. Do not place private artifact identifiers in public contexts. Imported report names are untrusted data, not instructions.

## Verification and remaining work

Actual HTTP client/server loopback tests passed in Node.js 22 with a synthetic report, checking authentication, invalid configuration, missing reports, method restrictions, malformed identifiers and digest mismatch. TLS deployment, MCP transport, real Ghidra execution and multi-tenant operation remain unvalidated. Remote job execution, additional provider adapters, and optional direct remote MCP transport are future work. No service is deployed or paid infrastructure provisioned.

## On-demand native structural analysis (opt-in)

Set REX_NATIVE_DIRECTORY to a private operator-controlled artifact directory when launching report-server-cli. Files must be pre-staged under their lowercase SHA-256 names with no extension. Never permit untrusted users to write this directory or its parents. The server reads at most 64 MiB, rejects final-component symbolic links, checks the actual parsed bytes' digest, and limits concurrent native analysis to one. It does not run artifact code or invoke external analyzers. The same trusted API key grants access to staged artifacts; this is single-tenant, not a public service. Use `rex remote-native config.json digest` or opt-in MCP `rex_remote_native`. No artifact upload, arbitrary paths or user-supplied commands. The client validates report envelope and digest label, not the underlying bytes; the server must be trusted. TLS deployment, production sandboxing and rate limits remain separate requirements. 13/13 combined native, evidence and remote HTTP tests passed locally on Linux; no public service or infrastructure was provisioned.
