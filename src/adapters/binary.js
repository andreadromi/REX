import { open } from "node:fs/promises";
import { binaryHeader } from "../intelligence.js";
// Reads at most 64 KiB; never runs binaries.
export async function inspectBinary(path){
  const file=await open(path,"r");
  try{
    const s=await file.stat();
    if(!s.isFile())throw new Error("Expected a regular file");
    const bytes=Buffer.alloc(Math.min(s.size,65536));
    const {bytesRead}=await file.read(bytes,0,bytes.length,0);
    return {...binaryHeader(bytes.subarray(0,bytesRead)),size:s.size,bytesInspected:bytesRead,scope:"header metadata only, not decompilation"};
  }finally{await file.close();}
}
