---
name: rex-fidelity
description: Measure how closely an authorized application or reimplementation matches a fixed reference, then prioritize and verify corrections. Use for clone or port fidelity checks, UI, pixel, motion, behavior or input/output comparison, evidence-based analysis of an authorized binary, and REX missions.
---

# REX agent workflow

1. Confirm authorization, scope, licenses, permissions and budgets. Use your own or authorized applications and an independent implementation when needed.
2. Define required states and modalities: structured snapshots, pixels, motion, behavior, evidence. Capture both applications with the same OS, locale, theme, viewport and test data. Use the local web adapter for authorized localhost fixtures, or the read-only macOS AX helper where permissions allow. Never manufacture observations.
3. Initialize a reference session with the approved snapshot (CLI `session-init`; sessions have no MCP tool). Do not modify the approved baseline. Record unsupported or inaccessible observations as unknown.
4. Compare snapshots and run pixel, motion and behavior tools for each required scenario. Use the evidence graph to label conclusions observed, inferred or unknown, with source links. Header inspection does not reveal full architecture.
5. Use rex_direct and rex_decide to prioritize the next small authorized correction. Preserve the previous capture, rebuild the target, recapture, use rex_drift against the same reference, re-run previously passed cases and evaluate the session. Do not change unrelated design details.
6. Run rex_contract against explicit required scenarios; run rex_audit for the agreed snapshot, pixels, motion and behavior reports; missing reports fail. rex_audit rejects `io`, so for CLI, API and file targets rex_contract is the gate for input/output. rex_evidence and rex_fuse reports carry no `pass` field, so judge evidence by their unresolved list, not through rex_audit. The session gate only covers structured snapshots; the multi-modal audit is separate. A passed result means measured evidence agrees, not that every internal behavior is known.
7. Stop when the user requests it, permissions are missing, safety limits apply, evidence is inaccessible, or the iteration/stall budget is reached. Report unresolved findings honestly.

Never override agent permissions or safety rules. REX is not a tool for bypassing protections or extracting secrets.

## Persistent missions

When rex_mission_status is available, resume the operator-approved mission before doing work. Use its tasks to collect measured observations. If rex_mission_record is enabled, submit only actual observations with the current expectedAttempt; refresh status after a stale-attempt error. Do not change the reference, invent observations, or repeatedly submit unchanged measurements to exhaust the budget. If persistent tools are unavailable, use the operator's existing CLI mission workflow. Do not claim completion beyond the approved measured scope.

## Adaptive completion loop (REX AutoGoal)

Collect a reference inventory before promising completion. Use rex_compile_goal to derive required modalities from discovered scenario kinds; resolve missing discovery and reference evidence. Ask the operator once to approve the generated scope and explicit exclusions before initializing a persistent mission. In each iteration, collect actual authorized observations, read rex_next_iteration if configured, follow its next tasks and record results. Never use a textual completion phrase as proof. Only a passing persisted mission can establish measured completion within its approved scope. An incomplete stop is not success. Respect operator cancellation and budget/permission boundaries.

## Fresh web mission verification

For approved disposable local web fixtures, use `draft-web-mission` to generate a reviewable measured baseline and pin the target URL, selectors, actions, probes and any motion exclusion. After approval and mission initialization, use `capture-web-mission-step` with the approved policy hash and current attempt to collect new target evidence; never replace it with a previous passing screenshot. Use `next-iteration` to direct the next correction. A failed or missing measurement is incomplete. Before reporting completion after any edit, capture and verify again. Respect the operator's limits. No live browser compatibility guarantee is implied.

## Unified analysis engine (optional REA provider)

Register only REX, not a separate REA agent server. These tools exist only when the operator has configured REA; without them, use the core tools and report deep analysis as unavailable. When rex_engine_status is present, start with it. Use rex_compile_goal and rex_providers for the approved scope; discover the needed provider capability with rex_analysis_discover, then call rex_analysis_call with its exact arguments, authorized artifact digest and claim. The response preserves provider content and returns a conservative evidence observation for rex_fuse. A response digest proves what was returned, not the truth or identity of the artifact. Independently measure required observations before marking them observed. Use rex_contract and the approved persistent mission to decide completion, with rex_audit for the modalities it accepts. Provider failures or missing capabilities remain incomplete. Never bypass permission or budget limits.
