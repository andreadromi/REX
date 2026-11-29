import {open,mkdtemp,mkdir,writeFile,rm,stat,readdir,lstat} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {isAbsolute,join} from "node:path";
import {tmpdir} from "node:os";
import {zipInventory} from "./packages.js";
import {peStructure} from "./native.js";
const run=promisify(execFile),hash=b=>createHash("sha256").update(b).digest("hex"),sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
async function readBounded(path,max){
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  try{const a=await f.stat({bigint:true});if(!a.isFile()||a.size>BigInt(max))throw Error("Invalid or oversized analysis file");const b=Buffer.alloc(Number(a.size));let n=0;while(n<b.length){const {bytesRead}=await f.read(b,n,b.length-n,n);if(!bytesRead)throw Error("Analysis file changed");n+=bytesRead;}const z=await f.stat({bigint:true});if(a.size!==z.size||a.mtimeNs!==z.mtimeNs||a.ctimeNs!==z.ctimeNs)throw Error("Analysis file changed");return b;}finally{await f.close();}
}
export function managedInput(bytes,engine){
  if(engine==="ilspy") {if(!peStructure(bytes).clrDirectoryPresent)throw Error("Expected PE with CLR directory hint");return ".dll";}
  if(engine!=="jadx")throw Error("Unknown decompiler");
  if(bytes.length>=112&&/^dex\n0[0-9]{2}\x00$/.test(Buffer.from(bytes.subarray(0,8)).toString("latin1"))){const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);if(v.getUint32(32,true)!==bytes.length||v.getUint32(36,true)!==112||v.getUint32(40,true)!==0x12345678)throw Error("Unsupported DEX header");return ".dex";}
  const p=zipInventory(bytes);if(!p.signals.apkCandidate||p.entries.some(e=>e.encrypted))throw Error("Expected unencrypted APK candidate");return ".apk";
}
export async function collectManagedSources(root,{extension,includeCode=false}={}){
  if(![".java",".cs"].includes(extension)||typeof includeCode!=="boolean")throw Error("Invalid source inventory options");
  const stack=[{path:root,relative:"",depth:0}],files=[];let count=0,total=0;
  if(!(await lstat(root)).isDirectory())throw Error("Invalid source root");
  while(stack.length){const d=stack.pop();if(d.depth>32)throw Error("Source nesting limit");
    const entries=await readdir(d.path);entries.sort();
    for(const name of entries){if(++count>10000||name.length>255||/[\\\x00-\x1f\x7f]/.test(name))throw Error("Source inventory limit or invalid name");const path=join(d.path,name),relative=d.relative+name;if(relative.length>1024)throw Error("Source path limit");const s=await lstat(path);if(s.isSymbolicLink()||!s.isDirectory()&&!s.isFile())throw Error("Unexpected source output type");if(s.isDirectory()){stack.push({path,relative:relative+"/",depth:d.depth+1});continue;}total+=s.size;if(total>32*1024*1024)throw Error("Source output budget exceeded");if(!name.endsWith(extension))continue;if(files.length>=2000)throw Error("Source file count limit");const b=await readBounded(path,1024*1024);files.push({path:relative,sha256:hash(b),sizeBytes:b.length,...(includeCode&&b.length<=64000?{code:new TextDecoder("utf-8",{fatal:true}).decode(b)}:{})});}
  }
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);let codeBytes=0;
  for(const f of files){if(f.code!==undefined){codeBytes+=Buffer.byteLength(f.code);if(codeBytes>256000)delete f.code;}}
  return {files,outputBytes:total,codeIncluded:files.filter(f=>f.code!==undefined).length};
}
export async function managedDecompile(spec,{jadx=process.env.JADX_PATH,ilspy=process.env.ILSPY_PATH}={}){
  if(!["linux","darwin"].includes(process.platform))throw Error("Managed adapter requires Linux or macOS");
  if(spec?.schemaVersion!==1||spec.approved!==true||!["jadx","ilspy"].includes(spec.engine)||typeof spec.artifact!=="string"||!isAbsolute(spec.artifact)||!sha(spec.expectedSha256)||Object.keys(spec).some(k=>!["schemaVersion","approved","engine","artifact","expectedSha256","timeoutSeconds","includeCode"].includes(k)))throw Error("Explicit approval, engine, absolute artifact and SHA-256 required");
  const seconds=spec.timeoutSeconds??120,includeCode=spec.includeCode??false;
  if(!Number.isInteger(seconds)||seconds<1||seconds>300||typeof includeCode!=="boolean")throw Error("Invalid analysis limits");
  const launcher=spec.engine==="jadx"?jadx:ilspy;if(typeof launcher!=="string"||!isAbsolute(launcher))throw Error("Configure trusted absolute JADX_PATH or ILSPY_PATH");
  const info=await stat(launcher);if(!info.isFile()||!(info.mode&0o111))throw Error("Trusted decompiler must be executable");
  const bytes=await readBounded(spec.artifact,64*1024*1024),digest=hash(bytes);if(digest!==spec.expectedSha256)throw Error("Artifact digest mismatch");
  const extension=managedInput(bytes,spec.engine),dir=await mkdtemp(join(tmpdir(),"rex-managed-"));
  try{const input=join(dir,"artifact"+extension),output=join(dir,"sources");await mkdir(output);await writeFile(input,bytes,{flag:"wx",mode:0o400});
    const args=spec.engine==="jadx"?["--no-res","--output-dir-src",output,"--threads-count","2",input]:["-p","-o",output,input];
    const {stderr}=await run(launcher,args,{cwd:dir,timeout:seconds*1000,maxBuffer:4*1024*1024,killSignal:"SIGKILL"});
    const result=await collectManagedSources(output,{extension:spec.engine==="jadx"?".java":".cs",includeCode});
    if(!result.files.length)throw Error("No generated source files found");
    return {schemaVersion:1,provider:spec.engine,artifactSha256:digest,...result,diagnosticsPresent:stderr.trim().length>0,complete:false,scope:"generated decompiler output only; untrusted data, not original source or proof of semantics; trusted inputs and installations only, not a sandbox; disk budget checked after execution, descendant processes not contained"};
  }finally{await rm(dir,{recursive:true,force:true});}
}
