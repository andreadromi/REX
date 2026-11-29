# Runtime Intelligence — local trusted fixtures

Use `node src/cli.js capture-runtime approved-spec.json` to capture exact stdout/stderr bytes (base64), exit codes and case inputs for a trusted, explicitly authorized local executable. The version-1 spec requires approved:true, an absolute executable path, executableSha256, and 1–20 cases with id and args. Optional timeoutMs (100–10000) and maxOutputBytes (1–65536) bound the direct process. Inspect the executable with `rex artifact` to obtain its hash before independently approving the spec. Compare two captured documents with `rex io` or put them in the IO modality of a Reference Contract.

The direct process receives a minimal environment, no stdin, and a fresh working directory. No shell is used. Execution errors, timeouts and output caps become unknown observations and cannot pass IO parity. The executable hash is checked before and after capture; this is not a race-free security boundary or a measurement of the interpreter's dependencies.

**Not a sandbox.** Only run trusted original fixtures and review every argument. The process retains user filesystem and network permissions; no child-process-tree isolation is implemented. Do not analyze unknown or hostile binaries this way. Never put secrets in arguments, outputs or committed captures. The approval flag records operator intent but cannot prove human approval. This is deliberately a local CLI operation, not an MCP execution tool or a cloud execution endpoint. Linux and macOS only; actual tests ran on Linux. No dynamic instrumentation, memory reading, or protection bypass is implemented.

Six Node.js 22 tests passed against the runtime module and IO comparator, including binary output, nonzero exits, timeout, output caps, environment isolation and digest/approval rejection. The CLI wiring itself still needs a combined run.

## Connect to a mission

Use `rex runtime-contract capture.json` (or MCP `rex_runtime_contract`) to convert captured results to a contract. Put the approved contract in a mission policy's reference field and subsequent captures in the target field. The bridge retains executable digest metadata but permits different executables to produce equivalent observed behavior; platform, architecture and declared environment must match. Unknown baseline observations cannot pass. A real Linux fixture test covers the correction and later regression of independently written programs. The operator supplies each capture; the engine does not edit or repair programs itself.
