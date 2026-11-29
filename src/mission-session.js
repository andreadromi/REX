import {mkdir,writeFile,open,rename,rm,stat} from "node:fs/promises";
import {constants} from "node:fs";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {missionPlan} from "./mission.js";
const maxBytes=4*1024*1024;
const hash=s=>createHash("sha256").update(s).digest("hex");
const canonical=value=>JSON.stringify(value,(_key,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const fingerprint=value=>hash(canonical(value));
const isHash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
function encode(value){const s=JSON.stringify(value);if(typeof s!=="string"||Buffer.byteLength(s)>maxBytes)throw Error("Mission document exceeds byte limit");return s;}
async function load(path){
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{
    const before=await file.stat({bigint:true});if(!before.isFile()||before.size<1n||before.size>BigInt(maxBytes))throw Error("Invalid or oversized mission document");
    const bytes=Buffer.alloc(Number(before.size));let offset=0;
    while(offset<bytes.length){const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("Mission document changed during read");offset+=bytesRead;}
    const after=await file.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Mission document changed during read");
    return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
  }finally{await file.close();}
}
async function atomic(path,value){
  const s=encode(value),temp=path+"."+randomUUID()+".tmp";
  try{const f=await open(temp,"wx",0o600);try{await f.writeFile(s);await f.sync();}finally{await f.close();}await rename(temp,path);}finally{await rm(temp,{force:true});}
}
function limits(maxAttempts,stallLimit){if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100||!Number.isInteger(stallLimit)||stallLimit<1||stallLimit>100)throw Error("Invalid mission budgets");}
export async function initMission(dir,policy,{maxAttempts=12,stallLimit=3}={}){
  limits(maxAttempts,stallLimit);
  // Validate the entire policy before creating a directory.
  missionPlan(policy,{target:{schemaVersion:1,scenarios:[]}});
  const serialized=encode(policy);
  const manifest={schemaVersion:1,policyHash:hash(serialized),maxAttempts,stallLimit};
  await mkdir(dir,{recursive:false,mode:0o700});
  await writeFile(join(dir,"policy.json"),serialized,{flag:"wx",mode:0o400});
  await writeFile(join(dir,"manifest.json"),encode(manifest),{flag:"wx",mode:0o400});
  await atomic(join(dir,"state.json"),{schemaVersion:2,history:[],last:null});
  return manifest;
}
async function inspect(dir){
  const policy=await load(join(dir,"policy.json")),manifest=await load(join(dir,"manifest.json")),state=await load(join(dir,"state.json"));
  if(manifest.schemaVersion!==1||hash(encode(policy))!==manifest.policyHash)throw Error("Mission policy integrity check failed");
  limits(manifest.maxAttempts,manifest.stallLimit);
  if(state.schemaVersion!==2||!Array.isArray(state.history)||state.history.length>manifest.maxAttempts||!state.history.every((h,i)=>h&&h.attempt===i+1&&isHash(h.inputHash)&&isHash(h.fingerprint)&&isHash(h.targetHash)))throw Error("Invalid or unsupported mission history; initialize a new mission for older formats");
  if(state.history.length===0?state.last!==null:!state.last||hash(encode(state.last.input))!==state.history.at(-1).inputHash)throw Error("Mission history integrity check failed");
  if(state.last&&(fingerprint(state.last.input)!==state.history.at(-1).fingerprint||hash(encode(state.last.input.target))!==state.history.at(-1).targetHash))throw Error("Mission history integrity check failed");
  if(state.history.length===1&&state.last.previous!==null||state.history.length>1&&(!state.last.previous||hash(encode(state.last.previous.target))!==state.history.at(-2).targetHash))throw Error("Previous target integrity check failed");
  return {policy,manifest,state};
}
function outcome(policy,state,manifest){
  if(!state.last)return {...missionPlan(policy,{target:{schemaVersion:1,scenarios:[]}}),decision:"collect_evidence",attempt:0,pass:false,policyHash:manifest.policyHash};
  // Recompute the decision from measurements, not saved agent pass flags.
  const result=missionPlan(policy,state.last.input,state.last.previous);
  const h=state.history;
  let repeats=0;for(let i=h.length-1;i>0&&h[i].fingerprint===h[i-1].fingerprint;i--)repeats++;
  const stop=!result.pass&&(h.length>=manifest.maxAttempts||repeats>=manifest.stallLimit);
  return {...result,decision:stop?"stop":result.decision,reason:stop?(h.length>=manifest.maxAttempts?"Attempt budget exhausted":"Repeated identical observations"):"",attempt:h.length,policyHash:manifest.policyHash};
}
export async function missionCancelled(dir){
  try{await stat(join(dir,"loop.cancel"));return true;}catch(e){if(e.code==="ENOENT")return false;throw e;}
}
const cancelledOutcome=result=>({...result,pass:false,decision:"stop",reason:"Mission cancelled by operator"});
async function currentOutcome(dir,policy,state,manifest){
  const result=outcome(policy,state,manifest);
  return await missionCancelled(dir)?cancelledOutcome(result):result;
}
function requirePolicy(manifest,expectedPolicyHash){
  if(expectedPolicyHash!==undefined&&(!isHash(expectedPolicyHash)||manifest.policyHash!==expectedPolicyHash))throw Error("Approved mission policy hash mismatch");
}
export async function missionStatus(dir,{expectedPolicyHash}={}){
  const {policy,state,manifest}=await inspect(dir);
  requirePolicy(manifest,expectedPolicyHash);
  return currentOutcome(dir,policy,state,manifest);
}
// Local capture preflight; callers must still use the locked record operation.
export async function missionCaptureContext(dir,{expectedPolicyHash}={}){
  const {policy,state,manifest}=await inspect(dir);
  requirePolicy(manifest,expectedPolicyHash);
  return {policy,status:await currentOutcome(dir,policy,state,manifest),maxAttempts:manifest.maxAttempts};
}
export async function recordMission(dir,input,{expectedPolicyHash,expectedAttempt}={}){
  if(expectedAttempt!==undefined&&(!Number.isInteger(expectedAttempt)||expectedAttempt<0))throw TypeError("Invalid expected attempt");
  const lockPath=join(dir,".mission.lock");
  let lock;try{lock=await open(lockPath,"wx",0o600);}catch(e){if(e.code==="EEXIST")throw Error("Mission is locked");throw e;}
  try{
    const {policy,manifest,state}=await inspect(dir);
    requirePolicy(manifest,expectedPolicyHash);
    if(expectedAttempt!==undefined&&expectedAttempt!==state.history.length)throw Error("Mission attempt changed; refresh status before recording");
    const prior=await currentOutcome(dir,policy,state,manifest);
    if(prior.decision==="stop")return {...prior,recorded:false};
    if(state.history.length>=manifest.maxAttempts)throw Error("Mission budget exhausted; initialize a new approved mission");
    const previous=state.last?{target:state.last.input.target}:null;
    // Validate current data before updating durable history.
    const result=missionPlan(policy,input,previous);
    const entry={attempt:state.history.length+1,inputHash:hash(encode(input)),fingerprint:fingerprint(input),targetHash:hash(encode(input.target))};
    const next={schemaVersion:2,history:[...state.history,entry],last:{input,previous}};
    const response=outcome(policy,next,manifest);
    if(response.pass!==result.pass)throw Error("Mission evaluation is inconsistent");
    if(await missionCancelled(dir))return {...cancelledOutcome(prior),recorded:false};
    await atomic(join(dir,"state.json"),next);
    return {...response,recorded:true};
  }finally{try{await lock.close();}finally{await rm(lockPath,{force:true});}}
}
