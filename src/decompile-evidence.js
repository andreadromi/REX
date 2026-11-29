import {createHash} from "node:crypto";
import {decompiledFunctions} from "./decompiled.js";
import {fuseEvidence} from "./fusion.js";
const hash=s=>createHash("sha256").update(s).digest("hex");
export function decompileEvidence(report,architecture,options){
  const validated=decompiledFunctions(report,architecture,options),sha=validated.artifactSha256;
  const observations=validated.functions.map(f=>{
    const claim="pseudocode:"+hash(f.id);
    return {id:"ghidra:"+claim,claim,provider:"ghidra-decompiler",source:"sha256:"+sha,artifactSha256:sha,...(f.status==="observed"?{status:"observed",value:{codeSha256:hash(f.code),length:f.code.length}}:{status:"unknown"})};
  });
  const document={schemaVersion:1,artifactSha256:sha,required:observations.map(o=>o.claim),observations};
  return {document,fusion:fuseEvidence(document),scope:"pseudocode availability and content fingerprints only; not semantic correctness, independent authentication or complete decompilation"};
}
