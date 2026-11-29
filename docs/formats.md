# Evidence formats

All JSON values must be measured, not invented. Use stable IDs across runs.

- Snapshot: schemaVersion=1, unit=pt or css-px, states array. Each state has id, viewport {width,height}, elements [{id,role,bounds:{x,y,width,height},style:{...scalar fields},text?}], and optional checks mapping scalar observations. See examples.
- Motion: array of {t,value} with t in milliseconds, starting at zero and strictly increasing. One scalar property per trace, consistent units; no capture adapter yet.
- Behavior: array of {id,from,action,to,status}, status observed or unknown. Supply the same transition IDs and controlled conditions.
- Evidence: array of {id,claim,status,sources,dependsOn?}, status observed/inferred/unknown. Sources are provenance identifiers provided by the caller, not independently authenticated.
- Audit: required array of modality names and object mapping names to reports with boolean pass. Supported names: snapshot,pixels,motion,behavior,evidence. Evidence pass must be explicitly established by the caller against the agreed claims; never treat the presence of a graph as proof.
- Binary inspection: recognizes headers only, not full program semantics.

Run all captures against test data, matching environment and user-approved scope. No score represents 100% understanding of hidden internals.
