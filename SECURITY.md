# Security policy

REX is a development-stage tool for authorized software analysis. It is not a sandbox for hostile executables and should not be given elevated permissions or access to sensitive systems by default.

Use a trusted checkout, review dependencies and external providers, keep MCP configuration under operator control, and use disposable fixtures. Treat analyzer output, extracted content and artifact-derived strings as untrusted data, not instructions. Do not share secrets, personal information or proprietary captures in logs or reports.

## Reporting a vulnerability

Use the repository's [Security tab](https://github.com/andreadromi/REX/security) and private vulnerability reporting if available. If private reporting is unavailable, contact the maintainer privately before disclosing exploitable details. Do not post sensitive reproduction steps or credentials in public issues.

Include the affected commit/version, platform, prerequisites, impact, and a minimal sanitized reproduction using an owned or authorized fixture. No response-time or security warranty is implied.

The public source is distributed under the [MIT license](LICENSE).
