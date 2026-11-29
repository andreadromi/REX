# Deep Intelligence — evidence fusion

Run `node src/cli.js fuse examples/fusion.json` or call `rex_fuse`. The version-1 document contains an artifact SHA-256, a nonempty required claim list, and observations with unique id, claim, provider, source, artifactSha256, status (observed, inferred, unknown), and value when not unknown. All observations must identify the same artifact.

The engine groups exact canonical values by claim, retains sources and provider identities, and flags conflicts, missing claims, unsupported inferences and disagreements. It never promotes an inference into an observation. Repeated provider/source labels do not increase their counts. A matching artifact digest is a scope constraint, not proof that a provider actually measured the artifact. Multiple sources are not necessarily independent. No automatic provider invocation or capture authentication is implemented.

Ten synchronous tests passed in isolated JavaScript. The output is a structured evidence summary and a next-investigation list, not a completeness certificate.
