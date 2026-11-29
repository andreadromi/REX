# Design DNA — measured design tokens

Use `node src/cli.js design-profile snapshot.json` or `rex_design_profile` to summarize measured typography, colors, spacing, radii, borders, shadows, opacity and supplied material/blur properties. `node src/cli.js design-diff reference.json target.json` or `rex_design_diff` compares token distributions by semantic role, flags missing evidence and returns bounded differences.

Tokens are exact measured strings or numbers, not inferred style recommendations. Use consistent capture units, canonical CSS/color representations and comparable states. Repeated occurrences across states are counted. Native accessibility captures may contain no style data; an empty profile never passes. This is not a pixel or layout comparator, a proof of identical design, or a detector of AI-generated design. Use Fidelity Core, pixel and motion comparators as well. Nine synchronous tests passed in isolated JavaScript. Real native material and animation capture remain unimplemented.

Design profiles accept `device-px` in addition to `pt` and `css-px`, but never compare different units as equivalent. Captured padding shorthand and layout tokens (display, alignItems, justifyContent) now participate in the measured distribution comparison. This does not supply native UIA/AX styles that were not measured. Eleven focused tests passed.
