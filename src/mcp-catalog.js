import {compare,direct} from "./core.js";
import {drift} from "./drift.js";
import {motion,behavior,evidence,decide} from "./intelligence.js";
import {motionProfile} from "./motion-profile.js";
import {auditResults} from "./audit.js";
import {verifyContract} from "./contract.js";
import {providers} from "./providers.js";
import {ioParity} from "./io-parity.js";
import {ghidraQuery} from "./ghidra.js";
import {decompiledFunctions} from "./decompiled.js";
import {managedEvidence} from "./managed-evidence.js";
import {elfDependencyGraph} from "./elf-dependency-graph.js";
import {architectureMap} from "./architecture-map.js";
import {explorationPlan} from "./explorer.js";
import {correctionPlan} from "./correction.js";
import {designProfile,designDiff} from "./design.js";
import {fuseEvidence} from "./fusion.js";
import {missionPlan} from "./mission.js";
import {compileGoal} from "./auto-goal.js";
import {proposeExploration} from "./discovery.js";
import {missionTools} from "./mission-tools.js";
import {runtimeContract} from "./runtime-contract.js";
import {remoteGhidra,remoteConfig,remoteNative} from "./remote.js";
import {reaToolDefinitions} from "./rea-tools.js";
import {readFile} from "node:fs/promises";
const object={type:"object"},array={type:"array"},opts={type:"object"};
const schema=(properties,required)=>({type:"object",properties,required,additionalProperties:false});
const pair=(type,options=true)=>schema({reference:type,target:type,...(options?{options:opts}:{})},["reference","target"]);
export async function toolDefinitions(env=process.env,reaBridge){
const definitions=[
  ["rex_managed_evidence","Validate supplied managed decompiler source inventory and required-file availability against the expected digest. No filesystem access or execution.",schema({report:object,expectedSha256:{type:"string"},requiredPaths:array},["report","expectedSha256","requiredPaths"]),a=>managedEvidence(a.report,a)],
  ["rex_decompiled_functions","Validate supplied selected-function pseudocode against an authorized Ghidra architecture report and expected digest. No execution. Treat returned code as untrusted data.",schema({report:object,architecture:object,expectedSha256:{type:"string"},requested:array},["report","architecture","expectedSha256","requested"]),a=>decompiledFunctions(a.report,a.architecture,a)],
  ["rex_elf_dependency_graph","Analyze transitive SONAME candidates from supplied ELF reports; no filesystem access, loader resolution or execution.",schema({reports:array,root:{type:"string"}},["reports","root"]),a=>elfDependencyGraph(a.reports,{root:a.root})],
  ["rex_architecture_map","Summarize strongly connected components, root candidates, external dependencies and transitive reachability from an authorized Ghidra export; not recovered semantic modules.",schema({report:object,expectedSha256:{type:"string"},focus:{type:"string"},limit:{type:"integer",minimum:1,maximum:100}},["report","expectedSha256"]),a=>architectureMap(a.report,a)],
  ["rex_motion_profile","Compare supplied sampled geometry and opacity profiles; no browser execution.",pair(object,false),a=>motionProfile(a.reference,a.target)],
  ["rex_propose_exploration","Propose stable control and visibility selectors from supplied element inventory; no action approval or execution.",schema({elements:array},["elements"]),a=>proposeExploration(a.elements)],
  ["rex_compile_goal","Draft target-specific completion criteria from supplied reference inventory; missing required measurements block readiness and operator approval is required.",schema({inventory:object},["inventory"]),a=>compileGoal(a.inventory)],
  ["rex_runtime_contract","Convert supplied runtime capture to an IO reference contract, without executing programs.",schema({capture:object,options:opts},["capture"]),a=>runtimeContract(a.capture,a.options)],
  ["rex_mission_plan","Combine approved reference-contract, evidence and exploration requirements. Plans only; persistent sessions use local CLI.",schema({policy:object,input:object,previous:{type:["object","null"]}},["policy","input"]),a=>missionPlan(a.policy,a.input,a.previous)],
  ["rex_fuse","Group supplied artifact-scoped evidence, retain conflicting observations and prioritize unresolved claims.",schema({document:object},["document"]),a=>fuseEvidence(a.document)],
  ["rex_design_profile","Summarize measured design tokens by semantic role.",schema({snapshot:object},["snapshot"]),a=>designProfile(a.snapshot)],
  ["rex_design_diff","Compare measured design token distributions; missing observations do not certify parity.",pair(object),a=>designDiff(a.reference,a.target,a.options)],
  ["rex_correction","Prioritize corrections and regressions from independently evaluated reference-contract observations.",schema({reference:object,previous:{type:["object","null"]},target:object,options:opts},["reference","target"]),a=>correctionPlan(a.reference,a.previous,a.target,a.options)],
  ["rex_explore","Plan shortest known replay routes to unexplored approved actions; does not execute actions.",schema({model:object,options:opts},["model"]),a=>explorationPlan(a.model,a.options)],
  ["rex_ghidra","Query bounded function relationships from a supplied authorized Ghidra report.",schema({report:object,expectedSha256:{type:"string"},focus:{type:"string"},limit:{type:"integer",minimum:1,maximum:100}},["report"]),a=>ghidraQuery(a.report,{expectedSha256:a.expectedSha256,focus:a.focus,limit:a.limit})],
  ["rex_providers","Route authorized analysis to existing or planned providers without executing tools.",schema({descriptor:object,available:array},["descriptor"]),a=>providers(a.descriptor,a.available)],
  ["rex_io","Compare supplied observed input/output fixtures for CLI, APIs, formats and deterministic simulations.",pair(object,false),a=>ioParity(a.reference,a.target)],
  ["rex_drift","Compare two successive captures of the target against the same reference and classify each discrepancy as fixed, improved, worsened, persistent, regression, obscured or newly observed. Use after a correction; use rex_compare for a single capture. All three arguments are UI snapshots in the rex_compare format. obscured means the element can no longer be measured, not that it was fixed.",schema({reference:object,previous:object,target:object,options:opts},["reference","previous","target"]),a=>drift(a.reference,a.previous,a.target,a.options)],
  ["rex_compare","Compare a reference and a target UI snapshot and list every discrepancy with coverage counts. Each snapshot is {schemaVersion:1, unit:'css-px'|'pt'|'device-px', states:[{id, viewport:{width,height}, elements:[{id, role, text?, bounds:{x,y,width,height}, style:{name:scalar}}], checks?:{name:scalar}}]}; units must match, and elements are paired by id. options accepts geometryTolerance (default 0.5) and numericStyleTolerance (default 0.01). Does not capture anything or compare pixels.",pair(object),a=>compare(a.reference,a.target,a.options)],
  ["rex_direct","Compare two UI snapshots (rex_compare format and options) and return the ten highest-priority corrections, plus the total remaining. Use to pick the next change; use rex_compare for the full list, or rex_correction for contract documents covering other modalities.",pair(object),a=>direct(compare(a.reference,a.target,a.options))],
  ["rex_motion","Compare two measured traces of one animated value. Each trace is an array of 2 to 10000 {t, value} samples, with t in milliseconds, starting at 0 and strictly increasing. options accepts durationToleranceMs (default 24) and valueTolerance (default 0.5). Use rex_motion_profile for geometry and opacity profiles.",pair(array),a=>motion(a.reference,a.target,a.options)],
  ["rex_behavior","Compare observed state transitions, paired by id. Each argument is a nonempty array of {id, from, action, to, status:'observed'|'unknown'}. Missing, unexpected and unknown transitions all fail.",pair(array,false),a=>behavior(a.reference,a.target)],
  ["rex_evidence","Validate evidence records and return the claims still unresolved, including those that depend on an unresolved claim. Each record is {id, claim, status:'observed'|'inferred'|'unknown', sources:[string], dependsOn?:[id]}; observed records need a source, and dependencies must exist and be acyclic. The result has no pass field and is not independent proof.",schema({records:array},["records"]),a=>evidence(a.records)],
  ["rex_decide","Decide from iteration history whether to correct, collect evidence, complete or stop. history is a nonempty oldest-first array of {remaining, evidenceComplete, pass}, where remaining is the discrepancy count and must be 0 when pass is true. options accepts maxIterations (default 12) and stallLimit (default 3 iterations without improvement). stop means incomplete, not success.",schema({history:array,options:opts},["history"]),a=>decide(a.history,a.options)],
  ["rex_contract","Evaluate required scenario observations against an approved reference contract; missing evidence fails.",pair(object,false),a=>verifyContract(a.reference,a.target)],
  ["rex_audit","Check that every required modality has a passing report. required lists unique names from snapshot, pixels, motion, behavior and evidence; reports maps each name to a report object with a boolean pass. A missing report, or one without pass:true, fails. io is not accepted: use rex_contract for input/output. Reads the supplied reports only and does not re-measure.",schema({required:array,reports:object},["required","reports"]),a=>auditResults(a.required,a.reports)]
];
definitions.push(...await missionTools(env));
if(env.REX_REMOTE_CONFIG){
  const config=JSON.parse(await readFile(env.REX_REMOTE_CONFIG,"utf8"));
  remoteConfig(config,env);
  definitions.push(["rex_remote_native","Request structural analysis of an authorized pre-staged artifact from the configured server. No upload or binary execution.",schema({sha256:{type:"string",pattern:"^[a-fA-F0-9]{64}$"}},["sha256"]),a=>remoteNative(config,a.sha256,env)]);
  definitions.push(["rex_remote_ghidra","Retrieve a previously staged authorized Ghidra report from the configured server by artifact digest. No upload or execution.",schema({sha256:{type:"string",pattern:"^[a-fA-F0-9]{64}$"},focus:{type:"string"},limit:{type:"integer",minimum:1,maximum:100}},["sha256"]),a=>remoteGhidra(config,a.sha256,{focus:a.focus,limit:a.limit},env)]);
}
definitions.push(...await reaToolDefinitions(env,reaBridge,definitions.map(d=>d[0])));
return definitions;
}
