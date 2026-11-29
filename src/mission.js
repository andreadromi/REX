import {verifyContract} from "./contract.js";
import {correctionPlan} from "./correction.js";
import {fuseEvidence} from "./fusion.js";
import {explorationPlan} from "./explorer.js";
import {validateGoalScope} from "./goal-scope.js";

export function missionPlan(policy,input,previous=null){
  if(!policy||policy.schemaVersion!==1||!policy.reference||!input||!input.target)throw TypeError("Invalid mission policy or observations");
  if(Object.keys(policy).some(k=>!["schemaVersion","reference","evidence","exploration","goalScope","webCapture"].includes(k)))throw TypeError("Unknown mission policy field");
  if(Object.keys(input).some(k=>!["target","evidence","transitions"].includes(k)))throw TypeError("Unknown mission observation field");
  const baseline=verifyContract(policy.reference,policy.reference);
  if(!baseline.pass)throw Error("Approved reference has unresolved observations");
  if(policy.goalScope!==undefined)validateGoalScope(policy.goalScope,policy.reference);
  const correction=correctionPlan(policy.reference,previous?.target??null,input.target);
  const tasks=correction.tasks.map(t=>({...t,category:"contract"}));
  const remaining={contract:correction.remaining,evidence:0,exploration:0};
  let evidence=null,exploration=null;
  if(policy.evidence!==undefined){
    if(!policy.evidence||!Array.isArray(policy.evidence.required))throw TypeError("Invalid evidence policy");
    evidence=fuseEvidence({schemaVersion:1,artifactSha256:policy.evidence.artifactSha256,required:policy.evidence.required,observations:input.evidence??[]});
    remaining.evidence=evidence.unresolved.length;
    for(const t of evidence.unresolved.slice(0,20))tasks.push({...t,priority:1,category:"evidence"});
  }else if(input.evidence!==undefined)throw Error("Evidence policy was not approved");
  if(policy.exploration!==undefined){
    if(!policy.exploration||!Array.isArray(policy.exploration.states))throw TypeError("Invalid exploration policy");
    exploration=explorationPlan({schemaVersion:1,start:policy.exploration.start,states:policy.exploration.states,transitions:input.transitions??[]},{maxDepth:policy.exploration.maxDepth??8,limit:20});
    remaining.exploration=exploration.remaining+exploration.blocked.length+exploration.deferred.length+exploration.unreachable.length;
    if(!exploration.completeWithinApprovedModel&&remaining.exploration===0)remaining.exploration=1;
    for(const t of exploration.next)tasks.push({...t,priority:1,category:"exploration",action:"Collect the next approved transition using the replay path",actionId:t.action});
    if(!exploration.completeWithinApprovedModel&&!exploration.next.length)tasks.push({priority:1,category:"exploration",action:"Resolve blocked, empty or unreachable exploration scope with the user; do not bypass approval"});
  }else if(input.transitions!==undefined)throw Error("Exploration policy was not approved");
  tasks.sort((a,b)=>a.priority-b.priority);
  const pass=correction.pass&&(!evidence||evidence.allRequiredReported)&&(!exploration||exploration.completeWithinApprovedModel);
  return {pass,decision:pass?"complete_within_scope":tasks[0]?.priority<=1?"collect_evidence":tasks[0]?.priority===2?"repair_regression":"correct",remaining,coverage:correction.coverage,changes:correction.changes,exploration:exploration?{coverage:exploration.coverage,blocked:exploration.blocked,deferred:exploration.deferred,unreachable:exploration.unreachable}:null,tasks:tasks.slice(0,20),scope:"approved supplied observations only; no source edits, automatic capture, or independent evidence authentication"};
}
