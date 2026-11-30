# Contributing to REX

Use a dedicated branch and a trusted checkout. Open a pull request describing the defect or feature, the measured scope, and evidence for the change.

```sh
npm ci
npm run check
node src/cli.js verify-mcp
```

Add regression tests covering successful and negative cases. Run the [full integration acceptance workflow](.github/workflows/rex-full-acceptance.yml) or reproduce it locally when touching integrations. Do not remove or weaken checks to make them pass; document any skips and prerequisites.

Preserve reference integrity, explicit operator approval, evidence provenance, cancellation and resource budgets. Do not treat inferred provider data as an observed fact. Include sanitized logs and disclose limitations; do not include credentials, private binaries, proprietary source, or unapproved captures.

Use owned or authorized disposable fixtures. Follow [SECURITY.md](SECURITY.md) for sensitive reports. Contributions are subject to the repository's [MIT license](LICENSE).
