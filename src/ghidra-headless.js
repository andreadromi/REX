import {open,mkdtemp,mkdir,writeFile,rm,stat} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {isAbsolute,join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {architectureMap} from "./architecture-map.js";
import {decompiledFunctions} from "./decompiled.js";
import {decompileEvidence} from "./decompile-evidence.js";
import {architecture} from "./architecture.js";
const run=promisify(execFile),sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
async function readBounded(path,limit){
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{const before=await f.stat({bigint:true});if(!before.isFile()||before.size<1n||before.size>BigInt(limit))throw Error("Invalid or oversized analysis file");const b=Buffer.alloc(Number(before.size));let n=0;while(n<b.length){const {bytesRead}=await f.read(b,n,b.length-n,n);if(!bytesRead)throw Error("Analysis file changed during read");n+=bytesRead;}const after=await f.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Analysis file changed during read");return b;}finally{await f.close();}
}
export async function ghidraHeadless(spec,{home=process.env.GHIDRA_HOME}={}){
  if(!["linux","darwin"].includes(process.platform))throw Error("Headless adapter requires Linux or macOS");
  if(spec?.schemaVersion!==1||spec.approved!==true||typeof spec.artifact!=="string"||!isAbsolute(spec.artifact)||!sha(spec.expectedSha256)||Object.keys(spec).some(k=>!["schemaVersion","approved","artifact","expectedSha256","analysisSeconds","decompileLimit","requested"].includes(k)))throw Error("Explicit approval, absolute artifact path and SHA-256 required");
  const safeId=id=>typeof id==="string"&&/^[A-Za-z0-9_:.+]{1,128}$/.test(id);
  const limit=spec.decompileLimit,requested=spec.requested;
  if(limit!==undefined&&(!Number.isInteger(limit)||limit<1||limit>10)||requested!==undefined&&(!Array.isArray(requested)||!requested.length||requested.length>10||new Set(requested).size!==requested.length||!requested.every(safeId))||limit!==undefined&&requested!==undefined)throw Error("Choose a bounded decompilation limit or distinct safe function IDs");
  const seconds=spec.analysisSeconds??90;
  if(!Number.isInteger(seconds)||seconds<1||seconds>300)throw Error("Invalid analysis timeout");
  if(typeof home!=="string"||!isAbsolute(home))throw Error("Set GHIDRA_HOME to a trusted absolute installation path");
  const launcher=join(home,"support","analyzeHeadless"),info=await stat(launcher);
  if(!info.isFile()||!(info.mode&0o111))throw Error("Trusted Ghidra launcher must be executable");
  const bytes=await readBounded(spec.artifact,64*1024*1024),digest=createHash("sha256").update(bytes).digest("hex");
  if(digest!==spec.expectedSha256)throw Error("Artifact digest mismatch");
  const dir=await mkdtemp(join(tmpdir(),"rex-headless-"));
  try{const input=join(dir,"artifact"),project=join(dir,"project"),reportPath=join(dir,"report.json");await mkdir(project);await writeFile(input,bytes,{flag:"wx",mode:0o400});
    const scripts=fileURLToPath(new URL("../integrations/ghidra/",import.meta.url));
    await run(launcher,[project,"rex","-import",input,"-scriptPath",scripts,"-postScript","RexExport.java",reportPath,"-analysisTimeoutPerFile",String(seconds),"-readOnly"],{cwd:dir,timeout:(seconds+60)*1000,maxBuffer:8*1024*1024,killSignal:"SIGKILL"});
    const report=JSON.parse((await readBounded(reportPath,32*1024*1024)).toString("utf8"));
    const map=architectureMap(report,{expectedSha256:digest});
    let decompilation=null,evidence=null;
    if(limit!==undefined||requested!==undefined){
      const known=new Map(report.functions.map(f=>[f.id,f]));
      const selected=requested??architecture(report).functions.filter(f=>!f.external&&safeId(f.id)).slice(0,limit).map(f=>f.id);
      if(!selected.length||selected.some(id=>!known.has(id)||known.get(id).external))throw Error("No valid selected internal functions");
      const project2=join(dir,"decompile-project"),output=join(dir,"decompiled.json");await mkdir(project2);
      await run(launcher,[project2,"rex-decompile","-import",input,"-scriptPath",scripts,"-postScript","RexDecompile.java",output,...selected,"-analysisTimeoutPerFile",String(seconds),"-readOnly"],{cwd:dir,timeout:(seconds+15*selected.length+60)*1000,maxBuffer:8*1024*1024,killSignal:"SIGKILL"});
      const raw=JSON.parse((await readBounded(output,4*1024*1024)).toString("utf8"));
      decompilation=decompiledFunctions(raw,report,{expectedSha256:digest,requested:selected});
      evidence=decompileEvidence(raw,report,{expectedSha256:digest,requested:selected});
    }
    return {schemaVersion:1,provider:"ghidra-headless",artifactSha256:digest,report,map,...(decompilation?{decompilation,evidence}:{}),scope:"static export and optional selected pseudocode; no artifact execution, original source, sandbox, process-tree containment or complete coverage guarantee"};
  }finally{await rm(dir,{recursive:true,force:true});}
}
