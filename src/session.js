import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { compare, direct } from "./core.js";
import { decide } from "./intelligence.js";
const hash = data => createHash("sha256").update(data).digest("hex");
const json = value => JSON.stringify(value,null,2)+"\n";
export async function initialize(dir, reference, {requiredStates=[],maxIterations=12,stallLimit=3}={}) {
  compare(reference, reference);
  if(!Array.isArray(requiredStates)||!requiredStates.every(s=>typeof s==="string"&&reference.states.some(r=>r.id===s)))throw new Error("Required states must be captured in the baseline");
  if(!Number.isInteger(maxIterations)||maxIterations<1||maxIterations>1000||!Number.isInteger(stallLimit)||stallLimit<1)throw new Error("Invalid iteration limits");
  const bytes=json(reference),manifest={schemaVersion:1,referenceHash:hash(bytes),requiredStates:requiredStates.length?[...new Set(requiredStates)].sort():reference.states.map(s=>s.id).sort(),maxIterations,stallLimit};
  await mkdir(dir,{recursive:false,mode:0o700});
  await writeFile(join(dir,"reference.json"),bytes,{flag:"wx",mode:0o400});
  await writeFile(join(dir,"manifest.json"),json(manifest),{flag:"wx",mode:0o400});
  return manifest;
}
export async function loadSession(dir) {
  const manifest=JSON.parse(await readFile(join(dir,"manifest.json"),"utf8"));
  const bytes=await readFile(join(dir,"reference.json"));
  if(manifest.schemaVersion!==1||hash(bytes)!==manifest.referenceHash)throw new Error("Baseline integrity check failed");
  if(!Number.isInteger(manifest.maxIterations)||manifest.maxIterations<1||manifest.maxIterations>1000||!Number.isInteger(manifest.stallLimit)||manifest.stallLimit<1)throw new Error("Invalid iteration limits");
  const reference=JSON.parse(bytes);
  compare(reference,reference);
  if(!Array.isArray(manifest.requiredStates)||!manifest.requiredStates.length||!manifest.requiredStates.every(s=>reference.states.some(r=>r.id===s)))throw new Error("Invalid required states");
  return {manifest,reference};
}
export async function evaluate(dir,target,{recordAttempt=false}={}) {
  if(typeof recordAttempt!=="boolean")throw TypeError("recordAttempt must be boolean");
  const {manifest,reference}=await loadSession(dir);
  const report=compare(reference,target);
  const evidenceComplete=manifest.requiredStates.every(id=>target.states.some(s=>s.id===id))&&report.coverage.referenceElements===report.coverage.matchedElements&&report.coverage.referenceChecks===report.coverage.comparedChecks&&report.coverage.referenceStyleFields===report.coverage.comparedStyleFields;
  const historyPath=join(dir,"history.json");
  let history=[];
  try {history=JSON.parse(await readFile(historyPath,"utf8"));}catch(e){if(e.code!=="ENOENT")throw e;}
  if(!Array.isArray(history)||!history.every(h=>h&&typeof h.targetHash==="string"&&/^[a-f0-9]{64}$/.test(h.targetHash)))throw new Error("Invalid session history");
  const entry={remaining:report.differences.length,evidenceComplete,pass:report.pass,targetHash:hash(json(target))};
  // An explicit correction attempt consumes budget even when its capture is unchanged.
  // Passive hook checks are deduplicated, but must use current measured results.
  const append=recordAttempt||history.at(-1)?.targetHash!==entry.targetHash;
  if(append)history.push(entry);
  else if(history.at(-1).remaining!==entry.remaining||history.at(-1).pass!==entry.pass||history.at(-1).evidenceComplete!==entry.evidenceComplete)throw new Error("Session history disagrees with current measurements");
  const decision=decide(history,manifest);
  if(append)await writeFile(historyPath,json(history),{mode:0o600});
  const result={...report,evidenceComplete,decision,tasks:direct(report).tasks,iteration:history.length,referenceHash:manifest.referenceHash,targetHash:entry.targetHash};
  await writeFile(join(dir,"latest.json"),json(result),{mode:0o600});
  return result;
}
