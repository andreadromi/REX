import {open} from "node:fs/promises";
import {createHash} from "node:crypto";
import {constants} from "node:fs";
import {identifyBytes} from "./signatures.js";
import {binaryHeader} from "./intelligence.js";
import {providers} from "./providers.js";
export async function inspectArtifact(path,{maxBytes=256*1024*1024}={}){
  if(!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>1024*1024*1024)throw RangeError("Invalid byte limit");
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const before=await file.stat({bigint:true});
    if(!before.isFile()||before.size>BigInt(maxBytes))throw Error("Expected a regular artifact within byte limit");
    const digest=createHash("sha256"),buf=Buffer.alloc(64*1024);let header=Buffer.alloc(0),total=0;
    for(;;){
      const {bytesRead}=await file.read(buf,0,buf.length,total);
      if(!bytesRead)break;
      total+=bytesRead;if(total>maxBytes)throw Error("Artifact grew beyond byte limit");
      const chunk=buf.subarray(0,bytesRead);
      if(header.length<65536)header=Buffer.concat([header,chunk.subarray(0,65536-header.length)]);
      digest.update(chunk);
    }
    const after=await file.stat({bigint:true});
    if(BigInt(total)!==before.size||before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Artifact changed during inspection");
    const signature=identifyBytes(header);
    let metadata=null;
    if(["MZ","ELF","Mach-O"].includes(signature.format)){
      try{metadata=binaryHeader(header);}catch(e){metadata={format:signature.format,warning:"Header incomplete or invalid"};}
    }
    const format=metadata?.format??signature.format;
    return {schemaVersion:1,sha256:digest.digest("hex"),size:total,signature,metadata,routing:providers({kind:["ZIP","SQLite","PNG","PDF"].includes(format)?"file":"binary",format}),scope:"read-only local bytes; signature hints are not a full parser or proof of file validity"};
  }finally{await file.close();}
}
