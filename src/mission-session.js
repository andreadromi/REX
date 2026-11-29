import {mkdir,readFile,writeFile,open,rename,rm,stat} from "node:fs/promises";
import {join} from "node:path";
import {createHash,randomUUID} from "node:crypto";
import {missionPlan} from "./mission.js";
const maxBytes=4*1024*1024;
const hash=s=>createHash("sha256").update(s).digest("hex");
function encode(value){const s=JSON.stringify(value);if(typeof s!=="string"||Buffer.byteLength(s)>maxBytes)throw Error("Mission document exceeds byte limit");return s;}
async function load(path){
  const info=await stat(path);if(!info.isFile()||info.size>maxBytes)throw Error("Invalid or oversized mission document");
  const s=await readFile(path,"utf8");if(Buffer.byteLength(s)>maxBytes)throw Error("Mission document exceeds byte limit");
  return JSON.parse(s);
}
async function atomic(path,value){
  const s=encode(value),temp=path+"."+randomUUID()+".tmp";
  try{await writeFile(temp,s,{flag:"wx",mode:0o600});await rename(temp,path);}finally{await rm(temp,{force:true});}
}
function limits(maxAttempts,stallLimit){if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100||!Number.isInteger(stallLimit)||stallLimit<1||stallLimit>100)throw Error("Invalid mission budgets");}
export async function initMission(dir,policy,{maxAttempts=12,stallLimit=3}={}){
  limits(maxAttempts,stallLimit);
  // Validate the entire policy before creating a directory.
  missionPlan(policy,{target:{schemaVersion:1,scenarios:[]}});
  const manifest={schemaVersion:1,policyHash:hash(encode(policy)),maxAttempts,stallLimit};
  await mkdir(dir,{recursive:false,mode:0o700});
  await writeFile(join(dir,"policy.json"),encode(policy),{flag:"wx",mode:0o400});
  await writeFile(join(dir,"manifest.json"),encode(manifest),{flag:"wx",mode:0o400});
  await atomic(join(dir,"state.json"),{schemaVersion:1,history:[],last:null});
  return manifest;
}
async function inspect(dir){
  const policy=await load(join(dir,"policy.json")),manifest=await load(join(dir,"manifest.json")),state=await load(join(dir,"state.json"));
  if(manifest.schemaVersion!==1||hash(encode(policy))!==manifest.policyHash)throw Error("Mission policy integrity check failed");
  limits(manifest.maxAttempts,manifest.stallLimit);
  if(state.schemaVersion!==1||!Array.isArray(state.history)||state.history.length>manifest.maxAttempts||!state.history.every((h,i)=>h&&h.attempt===i+1&&typeof h.inputHash==="string"&&/^[a-f0-9]{64}$/.test(h.inputHash)))throw Error("Invalid mission history");
  if(state.history.length===0?state.last!==null:!state.last||hash(encode(state.last.input))!==state.history.at(-1).inputHash)throw Error("Mission history integrity check failed");
  return {policy,manifest,state};
}
function outcome(policy,state,manifest){
  if(!state.last)return {decision:"collect_evidence",attempt:0,pass:false,tasks:[],scope:"No recorded observations"};
  // Recompute the decision from measurements, not saved agent pass flags.
  const result=missionPlan(policy,state.last.input,state.last.previous);
  const h=state.history;
  let repeats=0;for(let i=h.length-1;i>0&&h[i].inputHash===h[i-1].inputHash;i--)repeats++;
  const stop=!result.pass&&(h.length>=manifest.maxAttempts||repeats>=manifest.stallLimit);
  return {...result,decision:stop?"stop":result.decision,reason:stop?(h.length>=manifest.maxAttempts?"Attempt budget exhausted":"Repeated identical observations"):"",attempt:h.length,policyHash:manifest.policyHash};
}
export async function missionStatus(dir){
  const {policy,state,manifest}=await inspect(dir);
  return outcome(policy,state,manifest);
}
export async function recordMission(dir,input){
  const lockPath=join(dir,".mission.lock");
  let lock;try{lock=await open(lockPath,"wx",0o600);}catch(e){if(e.code==="EEXIST")throw Error("Mission is locked");throw e;}
  try{
    const {policy,manifest,state}=await inspect(dir);
    const prior=outcome(policy,state,manifest);
    if(prior.decision==="stop")return {...prior,recorded:false};
    if(state.history.length>=manifest.maxAttempts)throw Error("Mission budget exhausted; initialize a new approved mission");
    const previous=state.last?{target:state.last.input.target}:null;
    // Validate current data before updating durable history.
    const result=missionPlan(policy,input,previous);
    const entry={attempt:state.history.length+1,inputHash:hash(encode(input))};
    const next={schemaVersion:1,history:[...state.history,entry],last:{input,previous}};
    const response=outcome(policy,next,manifest);
    if(response.pass!==result.pass)throw Error("Mission evaluation is inconsistent");
    await atomic(join(dir,"state.json"),next);
    return {...response,recorded:true};
  }finally{try{await lock.close();}finally{await rm(lockPath,{force:true});}}
}
