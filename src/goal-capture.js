import {compileGoal} from "./auto-goal.js";
import {captureRuntime,validateRuntimeSpec} from "./runtime.js";
import {runtimeContract} from "./runtime-contract.js";
import {missionCaptureContext,recordMission,missionCancelled} from "./mission-session.js";
export function goalFromRuntime(capture){
  const contract=runtimeContract(capture);
  const scenario=contract.scenarios[0];
  const inventory={schemaVersion:1,descriptor:{kind:"cli"},scenarios:[{id:scenario.id,kind:"io",observations:scenario.observations}]};
  return {...compileGoal(inventory),provenance:contract.provenance,discoveryScope:"explicitly authorized runtime test cases only; additional inputs and behaviors may remain undiscovered"};
}
export async function captureGoal(spec){
  return goalFromRuntime(await captureRuntime(spec));
}
export async function captureMissionStep(dir,spec,{expectedPolicyHash,expectedAttempt}={}){
  if(typeof expectedPolicyHash!=="string"||!/^[a-f0-9]{64}$/.test(expectedPolicyHash)||!Number.isInteger(expectedAttempt)||expectedAttempt<0)throw Error("Approved policy hash and current attempt are required");
  spec=validateRuntimeSpec(spec);
  const {policy,status:current,maxAttempts}=await missionCaptureContext(dir,{expectedPolicyHash});
  if(current.attempt!==expectedAttempt)throw Error("Mission attempt changed; refresh status before capture");
  if(await missionCancelled(dir))throw Error("Mission cancelled by operator");
  if(current.decision==="stop")return {...current,recorded:false};
  if(current.attempt>=maxAttempts)throw Error("Mission budget exhausted before capture");
  const scenarios=policy.reference.scenarios,s=scenarios[0];
  if(policy.evidence!==undefined||policy.exploration!==undefined||scenarios.length!==1||s.id!=="runtime"||s.required.length!==1||s.required[0]!=="io")throw Error("Runtime-only mission required");
  const cases=s.observations.io.cases,approved=new Map(cases.map(c=>[c.id,c.input]));
  if(!Array.isArray(spec?.cases)||spec.cases.length!==approved.size)throw Error("Runtime cases differ from approved mission");
  const seen=new Set();
  for(const c of spec.cases){
    const a=approved.get(c?.id);
    if(!a||seen.has(c.id)||!Array.isArray(c.args)||JSON.stringify(c.args)!==JSON.stringify(a.args)||a.platform!==process.platform||a.arch!==process.arch||a.environment!=="minimal C locale, UTC, new working directory per case")throw Error("Runtime cases differ from approved mission");
    seen.add(c.id);
  }
  let target;
  try{target=runtimeContract(await captureRuntime(spec));}
  catch{
    if(await missionCancelled(dir))throw Error("Mission cancelled during capture; results not recorded");
    const failed=await recordMission(dir,{target:{schemaVersion:1,scenarios:[]}},{expectedPolicyHash,expectedAttempt});
    return {...failed,captureFailed:true};
  }
  if(await missionCancelled(dir))throw Error("Mission cancelled during capture; results not recorded");
  return recordMission(dir,{target},{expectedPolicyHash,expectedAttempt});
}
