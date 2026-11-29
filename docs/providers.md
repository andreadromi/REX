# Universal provider layer

The target descriptor accepts kind, platform, format and observed signals (e.g. electron-package, asar, dotnet-metadata). It routes explicit observations, not arbitrary executable content. Catalog status differentiates built-in capabilities, experimental adapters, and planned external integrations. A reported installation does not validate an integration.

REX does not yet invoke JADX, ILSpy, LIEF, pywinauto, ASAR or AT-SPI. The existing Ghidra and native/web capture adapters remain experimental. No external project code was copied or installed.

## Input/output parity

The version-1 fixture has cases with unique id, input (JSON), status observed/unknown and output (required when observed). Capture under identical approved test conditions; sanitize personal data and secrets. JSON objects compare independently of key order, arrays preserve order, and exit codes, stdout, response bodies and other fields compare exactly. A missing/unknown case or an unmatched input fails, as does an unexpected case. The engine never runs supplied commands or sends network requests.

The io modality can be added to a Reference Contract's required list and observations map. REX derives its result from supplied fixture data, not a submitted pass flag. The result does not certify that captures are authentic or that untested behavior is equivalent.
