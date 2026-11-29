import {createHash} from "node:crypto";
import {fuseEvidence} from "./fusion.js";
const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x),hash=x=>createHash("sha256").update(x).digest("hex");
function validPath(x,ext){return typeof x==="string"&&x.length<=1024&&x.endsWith(ext)&&x.split("/").every(p=>p.length>0&&p.length<=255&&p!=="."&&p!==".."&&!/[\\\x00-\x1f\x7f:]/.test(p));}
export function managedEvidence(report,{expectedSha256,requiredPaths}={}){
  if(!sha(expectedSha256)||report?.schemaVersion!==1||!["jadx","ilspy"].includes(report.provider)||report.artifactSha256!==expectedSha256||!Array.isArray(report.files)||report.files.length>2000||report.complete!==false)throw Error("Invalid managed report or artifact digest mismatch");
  const ext=report.provider==="jadx"?".java":".cs";
  if(!Array.isArray(requiredPaths)||!requiredPaths.length||requiredPaths.length>200||new Set(requiredPaths).size!==requiredPaths.length||!requiredPaths.every(p=>validPath(p,ext)))throw Error("Invalid required source paths");
  const files=new Map();
  for(const f of report.files){if(!validPath(f?.path,ext)||files.has(f.path)||!sha(f.sha256)||!Number.isSafeInteger(f.sizeBytes)||f.sizeBytes<0||f.sizeBytes>1024*1024)throw Error("Invalid or duplicate source record");
    if(Object.hasOwn(f,"code")&&(typeof f.code!=="string"||Buffer.byteLength(f.code)!==f.sizeBytes||hash(f.code)!==f.sha256))throw Error("Source content digest mismatch");files.set(f.path,f);}
  const observations=requiredPaths.map(path=>{const claim="managed-source:"+hash(report.provider+":"+path),f=files.get(path);return {id:report.provider+":"+claim,claim,provider:report.provider,source:"sha256:"+expectedSha256,artifactSha256:expectedSha256,...(f?{status:"observed",value:{path,sha256:f.sha256,sizeBytes:f.sizeBytes}}:{status:"unknown"})};});
  const document={schemaVersion:1,artifactSha256:expectedSha256,required:observations.map(o=>o.claim),observations};
  return {document,fusion:fuseEvidence(document),scope:"required generated-source availability and reported digests only; no source recovery, authenticity or semantic-equivalence guarantee"};
}
