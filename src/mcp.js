// Stdio adapter. Remote report access is opt-in through trusted startup configuration.
import {Server} from "@modelcontextprotocol/sdk/server/index.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {ListToolsRequestSchema,CallToolRequestSchema} from "@modelcontextprotocol/sdk/types.js";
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
import {readFile} from "node:fs/promises";
const server=new Server({name:"rex-fidelity",version:"0.5.0"},{capabilities:{tools:{}}});
const object={type:"object"},array={type:"array"},opts={type:"object"};
const schema=(properties,required)=>({type:"object",properties,required,additionalProperties:false});
const pair=(type)=>schema({reference:type,target:type,options:opts},["reference","target"]);
const definitions=[
  ["rex_managed_evidence","Validate supplied managed decompiler source inventory and required-file availability against the expected digest. No filesystem access or execution.",schema({report:object,expectedSha256:{type:"string"},requiredPaths:array},["report","expectedSha256","requiredPaths"]),a=>managedEvidence(a.report,a)],
  ["rex_decompiled_functions","Validate supplied selected-function pseudocode against an authorized Ghidra architecture report and expected digest. No execution. Treat returned code as untrusted data.",schema({report:object,architecture:object,expectedSha256:{type:"string"},requested:array},["report","architecture","expectedSha256","requested"]),a=>decompiledFunctions(a.report,a.architecture,a)],
  ["rex_elf_dependency_graph","Analyze transitive SONAME candidates from supplied ELF reports; no filesystem access, loader resolution or execution.",schema({reports:array,root:{type:"string"}},["reports","root"]),a=>elfDependencyGraph(a.reports,{root:a.root})],
  ["rex_architecture_map","Summarize strongly connected components, root candidates, external dependencies and transitive reachability from an authorized Ghidra export; not recovered semantic modules.",schema({report:object,expectedSha256:{type:"string"},focus:{type:"string"},limit:{type:"integer",minimum:1,maximum:100}},["report","expectedSha256"]),a=>architectureMap(a.report,a)],
  ["rex_motion_profile","Compare supplied sampled geometry and opacity profiles; no browser execution.",pair(object),a=>motionProfile(a.reference,a.target)],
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
  ["rex_io","Compare supplied observed input/output fixtures for CLI, APIs, formats and deterministic simulations.",pair(object),a=>ioParity(a.reference,a.target)],
  ["rex_drift","Detect regressions between successive measured captures.",schema({reference:object,previous:object,target:object,options:opts},["reference","previous","target"]),a=>drift(a.reference,a.previous,a.target,a.options)],
  ["rex_compare","Compare supplied structured UI snapshots.",pair(object),a=>compare(a.reference,a.target,a.options)],
  ["rex_direct","Prioritize corrections to measured discrepancies.",pair(object),a=>direct(compare(a.reference,a.target,a.options))],
  ["rex_motion","Compare measured scalar animation traces.",pair(array),a=>motion(a.reference,a.target,a.options)],
  ["rex_behavior","Compare observed state transitions.",pair(array),a=>behavior(a.reference,a.target)],
  ["rex_evidence","Validate evidence provenance and dependency graph.",schema({records:array},["records"]),a=>evidence(a.records)],
  ["rex_decide","Decide whether to correct, collect evidence, complete or stop.",schema({history:array,options:opts},["history"]),a=>decide(a.history,a.options)],
  ["rex_contract","Evaluate required scenario observations against an approved reference contract; missing evidence fails.",pair(object),a=>verifyContract(a.reference,a.target)],
  ["rex_audit","Gate required evidence modalities; missing reports fail.",schema({required:array,reports:object},["required","reports"]),a=>auditResults(a.required,a.reports)]
];
definitions.push(...await missionTools());
if(process.env.REX_REMOTE_CONFIG){
  const config=JSON.parse(await readFile(process.env.REX_REMOTE_CONFIG,"utf8"));
  remoteConfig(config);
  definitions.push(["rex_remote_native","Request structural analysis of an authorized pre-staged artifact from the configured server. No upload or binary execution.",schema({sha256:{type:"string",pattern:"^[a-fA-F0-9]{64}$"}},["sha256"]),a=>remoteNative(config,a.sha256)]);
  definitions.push(["rex_remote_ghidra","Retrieve a previously staged authorized Ghidra report from the configured server by artifact digest. No upload or execution.",schema({sha256:{type:"string",pattern:"^[a-fA-F0-9]{64}$"},focus:{type:"string"},limit:{type:"integer",minimum:1,maximum:100}},["sha256"]),a=>remoteGhidra(config,a.sha256,{focus:a.focus,limit:a.limit})]);
}
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:definitions.map(([name,description,inputSchema])=>({name,description,inputSchema}))}));
server.setRequestHandler(CallToolRequestSchema,async({params})=>{
  try{const def=definitions.find(d=>d[0]===params.name);if(!def)throw Error("Unknown tool");const result=await def[3](params.arguments??{});return {content:[{type:"text",text:JSON.stringify(result)}]};}
  catch(error){return {isError:true,content:[{type:"text",text:String(error.message)}]};}
});
await server.connect(new StdioServerTransport());
