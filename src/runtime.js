import {execFile} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtemp,rm,open,realpath} from "node:fs/promises";
import {constants} from "node:fs";
import {tmpdir} from "node:os";
import {isAbsolute,join} from "node:path";
const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/i.test(x);
async function executableHash(path){
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const start=await file.stat({bigint:true});
    if(!start.isFile()||start.size>268435456n)throw Error("Expected a regular executable <=256 MiB");
    const h=createHash("sha256"),buf=Buffer.alloc(65536);let offset=0;
    for(;;){const {bytesRead}=await file.read(buf,0,buf.length,offset);if(!bytesRead)break;offset+=bytesRead;if(offset>268435456)throw Error("Executable grew during hashing");h.update(buf.subarray(0,bytesRead));}
    const end=await file.stat({bigint:true});
    if(BigInt(offset)!==start.size||start.size!==end.size||start.mtimeNs!==end.mtimeNs||start.ctimeNs!==end.ctimeNs)throw Error("Executable changed during hashing");
    return h.digest("hex");
  }finally{await file.close();}
}
function invoke(executable,args,cwd,timeout,maxBuffer){
  return new Promise(resolve=>{
    const child=execFile(executable,args,{cwd,env:{PATH:"/usr/bin:/bin",LANG:"C",LC_ALL:"C",TZ:"UTC"},shell:false,encoding:"buffer",timeout,killSignal:"SIGKILL",maxBuffer},(error,stdout,stderr)=>{
      if(error&&(error.killed||error.signal||!Number.isInteger(error.code)))return resolve({status:"unknown",reason:error.code==="ERR_CHILD_PROCESS_STDIO_MAXBUFFER"?"output_limit":"execution_failed_or_timed_out"});
      resolve({status:"observed",output:{exitCode:error?error.code:0,stdoutBase64:stdout.toString("base64"),stderrBase64:stderr.toString("base64")}});
    });
    child.stdin?.on("error",()=>{});child.stdin?.end();
  });
}
export function validateRuntimeSpec(spec){
  if(!["linux","darwin"].includes(process.platform))throw Error("Runtime fixtures currently require Linux or macOS");
  if(!spec||spec.schemaVersion!==1||spec.approved!==true||typeof spec.executable!=="string"||!isAbsolute(spec.executable)||!digest(spec.executableSha256)||!Array.isArray(spec.cases)||!spec.cases.length||spec.cases.length>20)throw Error("Explicitly approved trusted executable, digest and 1-20 cases required");
  const timeout=spec.timeoutMs??3000,maxBuffer=spec.maxOutputBytes??65536;
  if(!Number.isInteger(timeout)||timeout<100||timeout>10000||!Number.isInteger(maxBuffer)||maxBuffer<1||maxBuffer>65536)throw Error("Invalid runtime limits");
  const seen=new Set();
  for(const c of spec.cases){
    if(!c||typeof c.id!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(c.id)||seen.has(c.id)||!Array.isArray(c.args)||c.args.length>32||!Array.from(c.args).every(a=>typeof a==="string"&&a.length<=2048&&!a.includes("\0")))throw Error("Invalid or duplicate runtime case");
    seen.add(c.id);
  }
  return {schemaVersion:1,approved:true,executable:spec.executable,executableSha256:spec.executableSha256.toLowerCase(),timeoutMs:timeout,maxOutputBytes:maxBuffer,cases:spec.cases.map(c=>({id:c.id,args:[...c.args]}))};
}
export async function captureRuntime(spec){
  spec=validateRuntimeSpec(spec);
  const timeout=spec.timeoutMs,maxBuffer=spec.maxOutputBytes;
  const executable=await realpath(spec.executable),expected=spec.executableSha256;
  if(await executableHash(executable)!==expected)throw Error("Executable SHA-256 mismatch");
  const cases=[];
  for(const c of spec.cases){
    if(await executableHash(executable)!==expected)throw Error("Executable changed before execution");
    const cwd=await mkdtemp(join(tmpdir(),"rex-runtime-"));
    try{
      const result=await invoke(executable,c.args,cwd,timeout,maxBuffer);
      cases.push({id:c.id,input:{args:c.args},...result});
    }finally{await rm(cwd,{recursive:true,force:true});}
  }
  if(await executableHash(executable)!==expected)throw Error("Executable changed during execution");
  return {schemaVersion:1,cases,provenance:{executableSha256:expected,platform:process.platform,arch:process.arch,environment:"minimal C locale, UTC, new working directory per case"},scope:"trusted local fixtures only; no sandbox, no network restriction, no child-process-tree containment"};
}
