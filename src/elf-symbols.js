import {open,mkdtemp,writeFile,rm} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {tmpdir} from "node:os";
import {join} from "node:path";
const MAX=64*1024*1024;
export function parseNm(text,{limit=1000}={}){
  if(typeof text!=="string"||text.length>4*1024*1024||!Number.isInteger(limit)||limit<1||limit>10000)throw Error("Invalid symbol inventory or limit");
  const symbols=[];let total=0;
  for(const line of text.split(/\r?\n/)){
    if(!line.trim())continue;
    const m=/^(\S{1,1024}) ([A-Za-z?])(?: ([0-9a-fA-F]+))?(?: ([0-9a-fA-F]+))? *$/.exec(line);
    if(!m||m[3]?.length>16||m[4]?.length>16)throw Error("Unsupported nm output record");
    total++;
    if(symbols.length<limit)symbols.push({name:m[1],type:m[2],address:m[3]??null,sizeHex:m[4]??null,undefined:["U","w","v"].includes(m[2])&&!m[3]});
  }
  return {total,truncated:total>limit,symbols};
}
export async function elfSymbols(path,{approved,expectedSha256,dynamic=false,limit=1000}={}){
  if(process.platform!=="linux")throw Error("GNU nm provider currently requires Linux");
  if(approved!==true||typeof expectedSha256!=="string"||!/^[a-f0-9]{64}$/i.test(expectedSha256)||typeof dynamic!=="boolean"||!Number.isInteger(limit)||limit<1||limit>10000)throw Error("Explicit approval, expected digest and valid limits required");
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));let bytes;
  try{const before=await f.stat({bigint:true});if(!before.isFile()||before.size<16n||before.size>BigInt(MAX))throw Error("Expected regular ELF file <=64 MiB");bytes=Buffer.alloc(Number(before.size));let offset=0;while(offset<bytes.length){const {bytesRead}=await f.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("Artifact changed during read");offset+=bytesRead;}const after=await f.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Artifact changed during read");}finally{await f.close();}
  if(bytes.subarray(0,4).toString("hex")!=="7f454c46")throw Error("Expected ELF magic");
  const sha=createHash("sha256").update(bytes).digest("hex");if(sha!==expectedSha256.toLowerCase())throw Error("Artifact digest mismatch");
  const dir=await mkdtemp(join(tmpdir(),"rex-nm-"));
  try{const input=join(dir,"artifact");await writeFile(input,bytes,{flag:"wx",mode:0o600});
    const {stdout,stderr}=await promisify(execFile)("/usr/bin/nm",["--format=posix","--no-demangle",...(dynamic?["--dynamic"]:[]),"--",input],{cwd:dir,env:{PATH:"/usr/bin:/bin",LANG:"C",LC_ALL:"C"},timeout:10000,maxBuffer:4*1024*1024,encoding:"utf8"});
    return {schemaVersion:1,provider:"gnu-nm",artifactSha256:sha,table:dynamic?"dynamic":"static",...parseNm(stdout,{limit}),diagnosticsPresent:stderr.trim().length>0,scope:"reported symbol records only; no symbol table completeness, recovered source or semantic equivalence; GNU nm parses trusted input, not a sandbox"};
  }finally{await rm(dir,{recursive:true,force:true});}
}
