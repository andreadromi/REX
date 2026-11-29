import {compileGoal} from "./auto-goal.js";
import {captureRuntime} from "./runtime.js";
import {runtimeContract} from "./runtime-contract.js";
import {missionStatus,recordMission} from "./mission-session.js";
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
  const current=await missionStatus(dir,{expectedPolicyHash});
  if(current.attempt!==expectedAttempt)throw Error("Mission attempt changed; refresh status before capture");
  if(current.decision==="stop")return {...current,recorded:false};
  const capture=await captureRuntime(spec),target=runtimeContract(capture);
  return recordMission(dir,{target},{expectedPolicyHash,expectedAttempt});
}
