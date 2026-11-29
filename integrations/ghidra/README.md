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

## Architecture map

`node src/ghidra-cli.js --map export.json authorized-original-file [function-id]` or `rex_architecture_map` with a supplied export and expected digest. Uses iterative strongly connected component analysis, identifies root candidates and external function references, and provides bounded transitive caller/callee reachability. These are graph properties, not recovered semantic modules or proven entry points. Digest matching checks the export's identity label, not independent capture authenticity. Six new tests and eight existing importer tests passed on Node 22.16.0, including a synthetic 15,000-function chain. No Ghidra execution or real client transport was tested in this run.

## Headless REX command (experimental)

Set `GHIDRA_HOME` to a trusted absolute installation path. `node src/cli.js ghidra-headless approved-spec.json` accepts schemaVersion:1, approved:true, absolute artifact, expectedSha256 (lowercase), and optional analysisSeconds (1–300). REX reads and checks up to 64 MiB of authorized bytes, stages a private copy, runs the existing static exporter with fixed arguments, validates the bounded report and builds an architecture map. Requires Linux/macOS and the external Ghidra/JDK installation. It does not execute the input binary or extract decompiled source. It is not a sandbox, and subprocess limits do not guarantee termination of descendant processes. Only trusted inputs/installations are supported. Three new subprocess tests with a synthetic launcher passed; actual Ghidra execution and CLI wiring remain unverified. No installation, network request or MCP execution endpoint is added.

## Selected-function pseudocode (experimental)

After obtaining RexExport function IDs, run the bundled `RexDecompile.java` script in a trusted Ghidra installation with a new output path followed by 1–10 distinct internal function IDs (headless `-postScript RexDecompile.java output.json ID ...`). It attempts static decompilation with a 15-second per-function budget, bounded function scan and output, and reports unknown functions explicitly. The Java script is uncompiled and untested against actual Ghidra in the current environment. `rex_decompiled_functions` or the JavaScript `decompiledFunctions` validates the supplied report against its architecture inventory and expected digest, preserves missing/failed results as unknown and returns bounded pseudocode. This is not original source, runtime equivalence, authenticated evidence or full automatic decompilation. Four importer tests passed in Node. The CLI headless wrapper still runs RexExport only; invoking RexDecompile remains a separate operator-controlled step. Actual MCP transport is untested.

## Automated selected-function orchestration

The headless spec now accepts either `decompileLimit` (1–10, selecting internal functions by existing call-degree ranking) or `requested` (1–10 distinct safe function IDs). REX stages the same input for a second isolated temporary project and invokes RexDecompile.java, validates the report and generates digest-scoped pseudocode availability evidence. Unknown results remain unresolved. The evidence may be reviewed for use in an approved mission; this is not an automatic mission initialization or a semantic equivalence check. Selection by degree is a heuristic, not a determination of functional importance. Two analyses may assign different addresses; unmatched results remain unresolved or fail validation. Four new tests with synthetic subprocesses passed. Actual Ghidra invocation and the Java exporter remain unvalidated; no real decompilation is claimed.

To incorporate pseudocode availability into a reviewed mission, use the evidence document's `artifactSha256` and `required` as the mission evidence policy and submit its `observations` with fresh target measurements. Two persisted mission tests demonstrate missing/conflicting evidence blocking the gate. Pseudocode fingerprints describe output text, not behavioral equivalence.
