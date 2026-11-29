import {open,mkdtemp,mkdir,writeFile,rm,stat} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {isAbsolute,join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {architectureMap} from "./architecture-map.js";
const run=promisify(execFile),sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
async function readBounded(path,limit){
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{const before=await f.stat({bigint:true});if(!before.isFile()||before.size<1n||before.size>BigInt(limit))throw Error("Invalid or oversized analysis file");const b=Buffer.alloc(Number(before.size));let n=0;while(n<b.length){const {bytesRead}=await f.read(b,n,b.length-n,n);if(!bytesRead)throw Error("Analysis file changed during read");n+=bytesRead;}const after=await f.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Analysis file changed during read");return b;}finally{await f.close();}
}
export async function ghidraHeadless(spec,{home=process.env.GHIDRA_HOME}={}){
  if(!["linux","darwin"].includes(process.platform))throw Error("Headless adapter requires Linux or macOS");
  if(spec?.schemaVersion!==1||spec.approved!==true||typeof spec.artifact!=="string"||!isAbsolute(spec.artifact)||!sha(spec.expectedSha256)||Object.keys(spec).some(k=>!["schemaVersion","approved","artifact","expectedSha256","analysisSeconds"].includes(k)))throw Error("Explicit approval, absolute artifact path and SHA-256 required");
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
    return {schemaVersion:1,provider:"ghidra-headless",artifactSha256:digest,report,map,scope:"static function and call export; no artifact execution, decompiled source, sandbox, process-tree containment or complete coverage guarantee"};
  }finally{await rm(dir,{recursive:true,force:true});}
}
