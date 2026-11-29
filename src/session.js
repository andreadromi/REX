import { mkdir, readFile, writeFile, open, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { compare, direct } from "./core.js";
import { decide } from "./intelligence.js";
const hash = data => createHash("sha256").update(data).digest("hex");
const json = value => JSON.stringify(value,null,2)+"\n";
const validLimits = (maxIterations,stallLimit) => Number.isInteger(maxIterations)&&maxIterations>=1&&maxIterations<=1000&&Number.isInteger(stallLimit)&&stallLimit>=1&&stallLimit<=1000;
async function atomicWrite(path,value) {
  const temp=path+"."+randomUUID()+".tmp";
  try {
    await writeFile(temp,json(value),{flag:"wx",mode:0o600});
    await rename(temp,path);
  } finally { await rm(temp,{force:true}); }
}
export async function initialize(dir,reference,{requiredStates=[],maxIterations=12,stallLimit=3}={}) {
  compare(reference,reference);
  if(!Array.isArray(requiredStates)||!requiredStates.every(s=>typeof s==="string"&&reference.states.some(r=>r.id===s)))throw new Error("Required states must be captured in the baseline");
  if(!validLimits(maxIterations,stallLimit))throw new Error("Invalid iteration limits");
  const bytes=json(reference),manifest={schemaVersion:1,referenceHash:hash(bytes),requiredStates:requiredStates.length?[...new Set(requiredStates)].sort():reference.states.map(s=>s.id).sort(),maxIterations,stallLimit};
  await mkdir(dir,{recursive:false,mode:0o700});
  await writeFile(join(dir,"reference.json"),bytes,{flag:"wx",mode:0o400});
  await writeFile(join(dir,"manifest.json"),json(manifest),{flag:"wx",mode:0o400});
  return manifest;
}
export async function loadSession(dir) {
  const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
  const bytes=await readFile(join(dir,"reference.json"));
  if(manifest?.schemaVersion!==1||hash(bytes)!==manifest.referenceHash)throw new Error("Baseline integrity check failed");
  const reference=JSON.parse(bytes);
  compare(reference,reference);
  if(!Array.isArray(manifest.requiredStates)||!manifest.requiredStates.length||new Set(manifest.requiredStates).size!==manifest.requiredStates.length||!manifest.requiredStates.every(s=>reference.states.some(r=>r.id===s)))throw new Error("Invalid required states");
  if(!validLimits(manifest.maxIterations,manifest.stallLimit))throw new Error("Invalid iteration limits");
  return {manifest,reference};
}
export async function evaluate(dir,target,{recordAttempt=true}={}) {
  if(typeof recordAttempt!=="boolean")throw new TypeError("recordAttempt must be boolean");
  const lockPath=join(dir,".session.lock");
  let lock;
  try{lock=await open(lockPath,"wx",0o600);}catch(e){if(e.code==="EEXIST")throw new Error("Session is locked by another evaluation");throw e;}
  try{
    const {manifest,reference}=await loadSession(dir);
    const report=compare(reference,target);
    const evidenceComplete=manifest.requiredStates.every(id=>target.states.some(s=>s.id===id))&&report.coverage.referenceElements===report.coverage.matchedElements&&report.coverage.referenceChecks===report.coverage.comparedChecks&&report.coverage.referenceStyleFields===report.coverage.comparedStyleFields;
    const historyPath=join(dir,"history.json");
    let history=[];
    try{history=JSON.parse(await readFile(historyPath,"utf8"));}catch(e){if(e.code!=="ENOENT")throw e;}
    if(!Array.isArray(history)||history.length>manifest.maxIterations||!history.every(h=>h&&typeof h.targetHash==="string"&&/^[a-f0-9]{64}$/.test(h.targetHash)&&Number.isInteger(h.remaining)&&h.remaining>=0&&typeof h.evidenceComplete==="boolean"&&h.pass===(h.remaining===0)))throw new Error("Invalid session history");
    const entry={remaining:report.differences.length,evidenceComplete,pass:report.pass,targetHash:hash(json(target))};
    const previous=history.at(-1);
    const recorded=previous?.targetHash===entry.targetHash;
    if(recorded&&(previous.remaining!==entry.remaining||previous.evidenceComplete!==entry.evidenceComplete||previous.pass!==entry.pass))throw new Error("Recorded evidence does not match current comparison");
    const priorDecision=history.length?decide(history,manifest):null;
    let decision;
    if(priorDecision?.action==="stop"||history.length>=manifest.maxIterations){
      decision=recorded&&priorDecision?.action==="complete"?priorDecision:{action:"stop",reason:priorDecision?.action==="stop"?priorDecision.reason:"Iteration budget exhausted"};
    }else if(recordAttempt){
      history.push(entry);
      await atomicWrite(historyPath,history);
      decision=decide(history,manifest);
    }else if(recorded){
      decision=priorDecision;
    }else{
      decision={action:"collect_evidence",reason:"Target snapshot has not been recorded as an explicit evaluation"};
    }
    const result={...report,evidenceComplete,decision,tasks:direct(report).tasks,iteration:history.length,referenceHash:manifest.referenceHash,targetHash:entry.targetHash,recorded:history.at(-1)?.targetHash===entry.targetHash};
    if(recordAttempt)await atomicWrite(join(dir,"latest.json"),result);
    return result;
  }finally{try{await lock.close();}finally{await rm(lockPath,{force:true});}}
}
