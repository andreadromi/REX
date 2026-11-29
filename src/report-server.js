import {createServer} from "node:http";
import {createHash,timingSafeEqual} from "node:crypto";
import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {join} from "node:path";
import {ghidraQuery} from "./ghidra.js";
import {inspectNative} from "./native.js";
const hash=s=>createHash("sha256").update(s).digest();
export function reportServer({directory,key,nativeDirectory}){
  if(typeof directory!=="string"||!directory||typeof key!=="string"||!/^[A-Za-z0-9._~-]{16,512}$/.test(key))throw Error("Invalid server configuration");
  if(nativeDirectory!==undefined&&(typeof nativeDirectory!=="string"||!nativeDirectory||typeof constants.O_NOFOLLOW!=="number"))throw Error("Invalid native artifact directory or no-follow support");
  let nativeBusy=false;
  const expected=hash("Bearer "+key),max=16*1024*1024;
  return createServer({requestTimeout:15000,headersTimeout:10000,maxHeaderSize:8192},async(req,res)=>{
    const send=(status,body)=>{res.writeHead(status,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff"});res.end(JSON.stringify(body));};
    if(!timingSafeEqual(hash(req.headers.authorization??""),expected)){send(401,{error:"Unauthorized"});return;}
    if(req.method!=="GET"){send(405,{error:"Method not allowed"});return;}
    if(req.url==="/v1/health"){send(200,{protocol:1,status:"ok",providers:["ghidra-report",...(nativeDirectory?["native-analysis"]:[])]});return;}
    const native=/^\/v1\/native\/analysis\/([a-f0-9]{64})$/.exec(req.url??"");
    if(native&&nativeDirectory){
      if(nativeBusy){send(429,{error:"Native provider busy"});return;}
      nativeBusy=true;
      try{
        const report=await inspectNative(join(nativeDirectory,native[1]),{noFollow:true});
        if(report.artifactSha256!==native[1])throw Error("Artifact digest mismatch");
        if(Buffer.byteLength(JSON.stringify(report))>max)throw Error("Oversized report");
        send(200,report);
      }catch(e){send(e.code==="ENOENT"?404:422,{error:"Native artifact unavailable or invalid"});}
      finally{nativeBusy=false;}
      return;
    }
    const match=/^\/v1\/ghidra\/reports\/([a-f0-9]{64})$/.exec(req.url??"");
    if(!match){send(404,{error:"Not found"});return;}
    let file;
    try{
      file=await open(join(directory,match[1]+".json"),constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0));
      const stat=await file.stat();if(!stat.isFile()||stat.size>max)throw Error("Invalid report");
      const buffer=Buffer.alloc(stat.size+1);let offset=0;
      while(offset<buffer.length){const {bytesRead}=await file.read(buffer,offset,buffer.length-offset,offset);if(!bytesRead)break;offset+=bytesRead;}
      if(offset!==stat.size)throw Error("Report size changed");
      const report=JSON.parse(buffer.subarray(0,offset).toString("utf8"));
      ghidraQuery(report,{expectedSha256:match[1]});
      send(200,report);
    }catch(e){send(e.code==="ENOENT"?404:422,{error:"Report unavailable or invalid"});}
    finally{await file?.close().catch(()=>{});}
  });
}
