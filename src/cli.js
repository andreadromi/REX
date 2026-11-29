#!/usr/bin/env node
import {readFile} from "node:fs/promises";
import {compare,direct} from "./core.js";
import {drift} from "./drift.js";
import {motion,behavior,evidence,decide} from "./intelligence.js";
import {motionProfile,captureMotion} from "./motion-profile.js";
import {initialize,evaluate} from "./session.js";
import {captureWeb} from "./adapters/web.js";
import {comparePng} from "./adapters/png.js";
import {inspectBinary} from "./adapters/binary.js";
import {auditResults} from "./audit.js";
import {verifyContract} from "./contract.js";
import {providers} from "./providers.js";
import {inspectArtifact} from "./artifact.js";
import {inspectElf} from "./elf.js";
import {ghidraHeadless} from "./ghidra-headless.js";
import {managedDecompile} from "./managed-decompiler.js";
import {managedEvidence} from "./managed-evidence.js";
import {inspectElfDependencyGraph} from "./elf-dependency-graph.js";
import {elfSymbols} from "./elf-symbols.js";
import {inspectElfDependencies} from "./elf-dependencies.js";
import {elfDependencyEvidence} from "./elf-dependency-evidence.js";
import {inspectMacho} from "./macho.js";
import {inspectNative} from "./native.js";
import {inspectPackage} from "./packages.js";
import {doctor,prepareAgent} from "./setup.js";
import {probeMcp} from "./mcp-probe.js";
import {planAgentInstall,installAgent} from "./install-agent.js";
import {compileGoal} from "./auto-goal.js";
import {screenBundle} from "./screen-goal.js";
import {nativeWindowBundle} from "./native-window.js";
import {windowsWindowDocument} from "./windows-window.js";
import {nativeWindowFiles,windowsWindowFiles} from "./native-window-files.js";
import {decodePixels} from "./pixel-codec.js";
import {explorationGoal} from "./exploration-goal.js";
import {captureExploration} from "./exploration-capture.js";
import {draftWebMission,captureWebMissionStep} from "./web-mission.js";
import {proposeExploration,discoverLocalWeb} from "./discovery.js";
import {captureGoal,captureMissionStep} from "./goal-capture.js";
import {nextIteration} from "./loop.js";
import {nativeEvidence} from "./native-evidence.js";
import {ioParity} from "./io-parity.js";
import {captureRuntime} from "./runtime.js";
import {runtimeContract} from "./runtime-contract.js";
import {remoteHealth,remoteGhidra,remoteNative} from "./remote.js";
import {explorationPlan} from "./explorer.js";
import {exploreWeb} from "./web-explorer.js";
import {designProfile,designDiff} from "./design.js";
import {fuseEvidence} from "./fusion.js";
import {correctionPlan} from "./correction.js";
import {initMission,recordMission,missionStatus} from "./mission-session.js";
const help=`REX — agent-native fidelity layer
  doctor
  verify-mcp
  prepare-agent <claude-code|codex|cursor> <new-output-dir>
  plan-agent-install <claude-code|codex|cursor> <absolute-project>
  install-agent <claude-code|codex|cursor> <absolute-project>
  compare|direct|gate <reference.json> <target.json>
  drift <reference.json> <previous.json> <target.json>
  session-init <session-dir> <reference.json>
  session-check <session-dir> <target.json>
  capture-web <spec.json> <output-dir>
  capture-runtime <approved-spec.json>
  runtime-contract <capture.json>
  pixels <reference.png> <target.png>
  motion|behavior <reference.json> <target.json>
  motion-profile <reference.json> <target.json>
  capture-motion <approved-local-spec.json>
  evidence <records.json>
  fuse <observations.json>
  compile-goal <reference-inventory.json>
  screen-bundle <screen-bundle.json>
  native-window-bundle <native-measurements.json>
  windows-window-bundle <windows-measurements.json>
  windows-window-files <approved-native-file-spec.json>
  native-window-files <approved-native-file-spec.json>
  exploration-goal <screen-bundle.json> <exploration-report.json>
  propose-exploration <elements.json>
  discover-web <approved-local-spec.json>
  capture-goal <approved-runtime-spec.json>
  capture-mission-step <dir> <approved-runtime-spec.json> <policy-hash> <expected-attempt>
  next-iteration <approved-mission-dir>
  mission-init <new-dir> <policy.json>
  mission-step <dir> <observations.json>
  mission-status <dir>
  director <history.json>
  explore <model.json>
  explore-web <approved-local-spec.json>
  capture-exploration <approved-local-spec.json>
  draft-web-mission <approved-web-plan.json>
  capture-web-mission-step <dir> <policy-hash> <expected-attempt>
  design-profile <snapshot.json>
  design-diff <reference.json> <target.json>
  correction <reference.json> <previous.json> <target.json>
  inspect <binary-file>
  inspect-elf <authorized-elf>
  ghidra-headless <approved-spec.json>
  managed-decompile <approved-spec.json>
  managed-evidence <report.json> <requirements.json>
  elf-dependency-graph <approved-artifacts.json>
  elf-symbols <authorized-elf> <approved-options.json>
  elf-dependencies <authorized-elf>
  elf-dependency-evidence <authorized-elf>
  inspect-macho <authorized-macho>
  inspect-native <authorized-native-file>
  inspect-package <asar|zip> <authorized-package>
  native-evidence <authorized-native-file> <required-claims.json>
  artifact <authorized-file>
  remote-check <config.json>
  remote-ghidra <config.json> <authorized-original>
  remote-native <config.json> <authorized-sha256>
  providers <descriptor.json>
  io <reference.json> <target.json>
  contract <reference.json> <target.json>
  audit <required-modalities.json> <reports.json>
Exit 0: report or passing gate; 1: gate/audit/session mismatch; 2: invalid input/error.`;
const load=async path=>JSON.parse(await readFile(path,"utf8"));
try{
  const [command,...args]=process.argv.slice(2);
  if(command==="--help"||command==="help"||!command){console.log(help);}
  else{
    const count={"verify-mcp":0,"plan-agent-install":2,"install-agent":2,"windows-window-files":1,"windows-window-bundle":1,"managed-evidence":2,"managed-decompile":1,"ghidra-headless":1,"elf-dependency-graph":1,"elf-dependency-evidence":1,"elf-dependencies":1,"elf-symbols":2,"native-window-files":1,"native-window-bundle":1,"draft-web-mission":1,"capture-web-mission-step":3,"motion-profile":2,"capture-motion":1,"capture-exploration":1,"propose-exploration":1,"discover-web":1,"exploration-goal":2,"screen-bundle":1,"capture-goal":1,"capture-mission-step":4,"compile-goal":1,"next-iteration":1,"inspect-package":2,doctor:0,"prepare-agent":2,"remote-native":2,"native-evidence":2,"inspect-native":1,"inspect-macho":1,"inspect-elf":1,"runtime-contract":1,"capture-runtime":1,"mission-init":2,"mission-step":2,"mission-status":1,fuse:1,"design-profile":1,"design-diff":2,"explore-web":1,correction:3,explore:1,"remote-check":1,"remote-ghidra":2,artifact:1,providers:1,io:2,contract:2,drift:3,compare:2,direct:2,gate:2,"session-init":2,"session-check":2,"capture-web":2,pixels:2,motion:2,behavior:2,evidence:1,director:1,inspect:1,audit:2};
    if(!Object.hasOwn(count,command)||args.length!==count[command])throw Error(help);
    const [a,b]=args;
    let result;
    switch(command){
      case "verify-mcp":result=await probeMcp();break;
      case "doctor":result=await doctor();break;
      case "plan-agent-install":result=await planAgentInstall(a,b);break;
      case "install-agent":result=await installAgent(a,b);break;
      case "prepare-agent":result=await prepareAgent(a,b);break;
      case "compare":case "direct":case "gate":{const r=compare(await load(a),await load(b));result=command==="direct"?direct(r):r;break;}
      case "drift":result=drift(await load(a),await load(b),await load(args[2]));break;
      case "session-init":result=await initialize(a,await load(b));break;
      case "session-check":result=await evaluate(a,await load(b),{recordAttempt:true});break;
      case "runtime-contract":result=runtimeContract(await load(a));break;
      case "capture-runtime":result=await captureRuntime(await load(a));break;
      case "capture-web":result=await captureWeb(await load(a),b);break;
      case "pixels":result=await comparePng(a,b);break;
      case "motion-profile":result=motionProfile(await load(a),await load(b));break;
      case "capture-motion":result=await captureMotion(await load(a));break;
      case "motion":result=motion(await load(a),await load(b));break;
      case "behavior":result=behavior(await load(a),await load(b));break;
      case "fuse":result=fuseEvidence(await load(a));break;
      case "evidence":result=evidence(await load(a));break;
      case "correction":result=correctionPlan(await load(a),await load(b),await load(args[2]));break;
      case "design-profile":result=designProfile(await load(a));break;
      case "design-diff":result=designDiff(await load(a),await load(b));break;
      case "draft-web-mission":result=await draftWebMission(await load(a));break;
      case "capture-web-mission-step":result=await captureWebMissionStep(a,{expectedPolicyHash:b,expectedAttempt:/^(0|[1-9][0-9]*)$/.test(args[2])?Number(args[2]):NaN});break;
      case "capture-exploration":result=await captureExploration(await load(a));break;
      case "explore-web":result=await exploreWeb(await load(a));break;
      case "explore":result=explorationPlan(await load(a));break;
      case "capture-goal":result=await captureGoal(await load(a));break;
      case "capture-mission-step":result=await captureMissionStep(a,await load(b),{expectedPolicyHash:args[2],expectedAttempt:/^(0|[1-9][0-9]*)$/.test(args[3])?Number(args[3]):NaN});break;
      case "propose-exploration":result=proposeExploration(await load(a));break;
      case "discover-web":result=await discoverLocalWeb(await load(a));break;
      case "exploration-goal":result=explorationGoal(await load(a),await load(b));break;
      case "native-window-files":result=await nativeWindowFiles(await load(a));break;
      case "windows-window-files":result=await windowsWindowFiles(await load(a));break;
      case "windows-window-bundle":result=windowsWindowDocument(await load(a));break;
      case "native-window-bundle":{const input=await load(a);result=nativeWindowBundle({...input,image:decodePixels(input.image)});break;}
      case "screen-bundle":result=screenBundle(await load(a));break;
      case "compile-goal":result=compileGoal(await load(a));break;
      case "next-iteration":result=await nextIteration(a);break;
      case "mission-init":result=await initMission(a,await load(b));break;
      case "mission-step":result=await recordMission(a,await load(b));break;
      case "mission-status":result=await missionStatus(a);break;
      case "director":result=decide(await load(a));break;
      case "native-evidence":result=await nativeEvidence(a,{required:await load(b)});break;
      case "inspect-package":result=await inspectPackage(b,a);break;
      case "inspect-native":result=await inspectNative(a);break;
      case "inspect-macho":result=await inspectMacho(a);break;
      case "elf-dependency-evidence":result=await elfDependencyEvidence(a);break;
      case "elf-dependencies":result=await inspectElfDependencies(a);break;
      case "elf-symbols":result=await elfSymbols(a,await load(b));break;
      case "elf-dependency-graph":result=await inspectElfDependencyGraph(await load(a));break;
      case "managed-evidence":result=managedEvidence(await load(a),await load(b));break;
      case "managed-decompile":result=await managedDecompile(await load(a));break;
      case "ghidra-headless":result=await ghidraHeadless(await load(a));break;
      case "inspect-elf":result=await inspectElf(a);break;
      case "inspect":result=await inspectBinary(a);break;
      case "artifact":result=await inspectArtifact(a);break;
      case "remote-check":result=await remoteHealth(await load(a));break;
      case "remote-native":result=await remoteNative(await load(a),b);break;
      case "remote-ghidra":{const {sha256}=await inspectArtifact(b);result=await remoteGhidra(await load(a),sha256);break;}
      case "providers":result=providers(await load(a));break;
      case "io":result=ioParity(await load(a),await load(b));break;
      case "contract":result=verifyContract(await load(a),await load(b));break;
      case "audit":result=auditResults(await load(a),await load(b));break;
    }
    console.log(JSON.stringify(result,null,2));
    if(["gate","audit","contract","io","mission-step","mission-status","capture-mission-step","capture-web-mission-step"].includes(command)&&!result.pass||command==="session-check"&&result.decision.action!=="complete")process.exitCode=1;
  }
}catch(error){console.error("REX: "+error.message);process.exitCode=2;}
