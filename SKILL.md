---
name: rex-fidelity
description: Compare authorized reference and target application snapshots and iteratively correct measured design and behavior discrepancies.
---

# Fidelity workflow

1. Confirm authorization and define the scope of states to measure. Use matching OS, locale, theme, viewport, data and coordinate units.
2. Capture the reference with trusted measurement tools, label stable state/element IDs, and save it as an approved baseline. Never modify the baseline to improve scores.
3. Capture the target using the same procedure. Do not invent values or infer inaccessible properties as facts.
4. Run rex_compare or the CLI compare command. Use rex_direct to prioritize differences. Investigate missing evidence rather than guessing.
5. Make small, authorized code changes in the target. Rebuild and recapture. Re-run all previous states to catch regressions.
6. Use the CLI gate or report.pass. A false result means measured differences remain. A true result means only the supplied observations agree. Explicitly report missing coverage and unsupported properties.
7. Stop on budget, permissions, safety constraints, repeated non-improvement or unavailable evidence; ask for necessary authorization rather than bypassing controls.

No screenshot capture or auto-correction is provided by the initial core; those are later adapters. 
