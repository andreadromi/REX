# Artifact identification

Run `node src/cli.js artifact /path/to/authorized-file` to identify known magic bytes, calculate SHA-256 over the exact file, and produce a provider routing hint. The engine reads regular local files only, enforces a default 256 MiB limit, and rejects ordinary file changes detected during inspection. It does not execute, extract or upload artifacts. File signatures are not a complete parser: ZIP does not establish APK identity, and overlapping Mach-O/Java magic is explicitly ambiguous.

Use the SHA-256 value as an artifact identity in evidence records. It verifies content identity when independently rehashed, not whether an observation actually came from that artifact. Evidence authenticity and capture environments require separate verification.
