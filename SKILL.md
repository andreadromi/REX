---
name: rex-fidelity
description: Measure authorized software fidelity, maintain a fixed baseline, prioritize evidence and verify corrections across supported modalities.
---

# REX agent workflow

1. Confirm authorization, scope, licenses, permissions and budgets. Use your own or authorized applications and an independent implementation when needed.
2. Define required states and modalities: structured snapshots, pixels, motion, behavior, evidence. Capture both applications with the same OS, locale, theme, viewport and test data. Use the local web adapter for authorized localhost fixtures, or the read-only macOS AX helper where permissions allow. Never manufacture observations.
3. Initialize a reference session with the approved snapshot. Do not modify the approved baseline. Record unsupported or inaccessible observations as unknown.
4. Compare snapshots and run pixel, motion and behavior tools for each required scenario. Use the evidence graph to label conclusions observed, inferred or unknown, with source links. Header inspection does not reveal full architecture.
5. Use rex_direct and rex_decide to prioritize the next small authorized correction. Preserve the previous target capture before each edit. Rebuild, recapture, invoke rex_drift with the same reference and both captures, and prioritize regressions/worsening or obscured evidence before new corrections. Re-run previously passed cases and explicitly evaluate the session. Do not change unrelated design details.
6. Run an audit requiring every agreed modality; missing reports fail. The session gate only covers structured snapshots; the multi-modal audit is separate. A passed result means measured evidence agrees, not that every internal behavior is known.
7. Stop when the user requests it, permissions are missing, safety limits apply, evidence is inaccessible, or the iteration/stall budget is reached. Report unresolved findings honestly.

Never override agent permissions or safety rules. REX is not a tool for bypassing protections or extracting secrets.
