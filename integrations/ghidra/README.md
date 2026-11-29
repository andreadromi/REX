# Ghidra provider (experimental, awaiting real Ghidra validation)

Use a trusted installed Ghidra release with its required JDK. Analyze an authorized binary in Ghidra, add this directory in Script Manager, and run RexExport.java. Choose a new report file. The exporter reads static function inventory and call relationships and includes the executable SHA-256, language and format. It does not run the analyzed binary. It limits function and call counts; truncation is explicit. A cancelled or failed export must be discarded.

Inspect with REX and independently hash the original:

```sh
node src/ghidra-cli.js exported.json /path/to/authorized-original
node src/ghidra-cli.js exported.json /path/to/authorized-original FUNCTION_ID
```

The query returns at most 25 ranked functions by default, plus bounded callers/callees for a selected ID. MCP tool rex_ghidra accepts a supplied report, expected digest, optional focus and limit (1-100). The MCP does not launch Ghidra or read arbitrary files. Matching digests establish equality with a supplied expected digest, not authenticity of the report itself.

For a local headless run using the official documented interface, use a newly created temporary project directory and the trusted Ghidra installation:

```sh
"$GHIDRA_HOME/support/analyzeHeadless" "$PROJECT_DIR" rex-test -import "$AUTHORIZED_BINARY" -scriptPath "$REX_DIR/integrations/ghidra" -postScript RexExport.java "$NEW_REPORT_PATH" -readOnly
```

Official references: https://github.com/NationalSecurityAgency/ghidra/blob/master/Ghidra/RuntimeScripts/support/analyzeHeadlessREADME.md and https://ghidra.re/ghidra_docs/api/ghidra/program/model/listing/Program.html.

Validation: eight importer tests passed in Node.js 22.16.0; Git blob hashes for the tested engine, dependency and test file match the repository. Native exporter compilation and a real headless analysis remain mandatory before marking this provider ready. No external code is vendored and no dynamic instrumentation or protection bypass is provided. Static observations are incomplete; no claim of full architecture or source recovery.

## Real integration test (Linux/macOS)

With a trusted Ghidra installation and C compiler, run `GHIDRA_HOME=/path/to/ghidra REX_GHIDRA_TEST=1 node --test test/ghidra.integration.test.js`. This compiles the original fixture, analyzes it in a temporary project without executing the binary, verifies its digest and checks a known static call relationship. The test has not yet run against a real Ghidra installation. No external downloads are performed by this test.
