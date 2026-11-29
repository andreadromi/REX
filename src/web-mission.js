import {captureExploration} from "./exploration-capture.js";
import {captureMotion} from "./motion-profile.js";
import {missionCaptureContext,recordMission,missionCancelled} from "./mission-session.js";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const selector=x=>typeof x==="string"&&x.length>0&&x.length<=500;
const object=x=>x&&typeof x==="object"&&!Array.isArray(x);
const keys=(x,allowed)=>object(x)&&Object.keys(x).every(k=>allowed.includes(k));
function localUrl(value){
  const u=new URL(value);
  if(u.protocol!=="http:"||u.hostname!=="127.0.0.1"||u.username||u.password||u.hash)throw Error("Use approved local HTTP fixtures");
  return u.href;
}
export function webMissionPlan(plan){
  if(!keys(plan,["schemaVersion","approved","referenceUrl","targetUrl","actions","probes","elements","maxAttempts","maxDepth","motionSelector","excludeMotion"])||plan.schemaVersion!==1||plan.approved!==true)throw Error("Explicit approved web capture plan required");
  const referenceUrl=localUrl(plan.referenceUrl),targetUrl=localUrl(plan.targetUrl);
  if(referenceUrl===targetUrl)throw Error("Reference and target URLs must differ");
  const entries=(list,max,action)=>{
    if(!Array.isArray(list)||!list.length||list.length>max||new Set(list.map(x=>x?.id)).size!==list.length||!list.every(x=>keys(x,action?["id","selector","approved"]:["id","selector"])&&id(x.id)&&selector(x.selector)&&(!action||x.approved===true)))throw Error("Invalid approved action or probe list");
    return list.map(x=>({id:x.id,selector:x.selector,...(action?{approved:true}:{})}));
  };
  const actions=entries(plan.actions,20,true),probes=entries(plan.probes,30,false);
  const maxAttempts=plan.maxAttempts??24,maxDepth=plan.maxDepth??4;
  if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>8)throw Error("Invalid exploration budget");
  if(plan.elements!==undefined&&(!object(plan.elements)||!Object.keys(plan.elements).length||Object.keys(plan.elements).length>100||!Object.entries(plan.elements).every(([k,v])=>id(k)&&selector(v))))throw Error("Invalid screen mapping");
  if(plan.excludeMotion===true?plan.motionSelector!==undefined:!selector(plan.motionSelector)||plan.excludeMotion!==undefined&&plan.excludeMotion!==false)throw Error("Select one motion or explicitly exclude motion");
  return {schemaVersion:1,approved:true,referenceUrl,targetUrl,actions,probes,maxAttempts,maxDepth,...(plan.elements===undefined?{}:{elements:plan.elements}),...(plan.excludeMotion===true?{excludeMotion:true}:{motionSelector:plan.motionSelector})};
}
async function capture(plan,url,options,{target=false}={}){
  const additionalScenarios=[];
  if(plan.motionSelector){
    try{additionalScenarios.push((await captureMotion({approved:true,url,selector:plan.motionSelector},options)).scenario);}
    catch(error){if(!target)throw error;additionalScenarios.push({id:"motion",kind:"animation",observations:{}});}
  }
  return captureExploration({approved:true,url,actions:plan.actions,probes:plan.probes,elements:plan.elements,maxAttempts:plan.maxAttempts,maxDepth:plan.maxDepth,excludedKinds:plan.excludeMotion?["animation"]:[],additionalScenarios},options);
}
export async function draftWebMission(plan,options){
  const approved=webMissionPlan(plan),result=await capture(approved,approved.referenceUrl,options),goal=result.goal;
  return {...goal,policy:goal.policy?{...goal.policy,webCapture:approved}:null,scope:"review capture plan, URLs, exclusions and measured reference before mission initialization; finite local fixture only"};
}
export async function captureWebMissionStep(dir,{expectedPolicyHash,expectedAttempt}={},options){
  if(typeof expectedPolicyHash!=="string"||!/^[a-f0-9]{64}$/.test(expectedPolicyHash)||!Number.isInteger(expectedAttempt)||expectedAttempt<0)throw Error("Approved policy hash and current attempt required");
  const {policy,status,maxAttempts}=await missionCaptureContext(dir,{expectedPolicyHash});
  if(status.attempt!==expectedAttempt)throw Error("Mission attempt changed; refresh status before capture");
  if(await missionCancelled(dir))throw Error("Mission cancelled by operator");
  if(status.decision==="stop")return {...status,recorded:false};
  if(status.attempt>=maxAttempts)throw Error("Mission budget exhausted before capture");
  if(!policy.webCapture||policy.evidence!==undefined||policy.exploration!==undefined)throw Error("Web capture-only mission required");
  const plan=webMissionPlan(policy.webCapture);
  let result;
  try{result=await capture(plan,plan.targetUrl,options,{target:true});}
  catch{
    if(await missionCancelled(dir))throw Error("Mission cancelled during capture; results not recorded");
    const failed=await recordMission(dir,{target:{schemaVersion:1,scenarios:[]}},{expectedPolicyHash,expectedAttempt});
    return {...failed,captureFailed:true};
  }
  if(await missionCancelled(dir))throw Error("Mission cancelled during capture; results not recorded");
  // Always record measured discrepancies, even if the target cannot define a complete reference.
  return recordMission(dir,{target:result.target},{expectedPolicyHash,expectedAttempt});
}
