import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {pixels} from "../intelligence.js";
async function readPng(path){
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const before=await file.stat({bigint:true});
    if(!before.isFile()||before.size<33n||before.size>64000000n)throw Error("Invalid or oversized PNG file");
    const header=Buffer.alloc(33);
    const {bytesRead}=await file.read(header,0,33,0);
    if(bytesRead!==33||header.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||header.readUInt32BE(8)!==13||header.toString("ascii",12,16)!=="IHDR")throw Error("Invalid PNG header");
    const width=header.readUInt32BE(16),height=header.readUInt32BE(20);
    if(!width||!height||width*height>16000000)throw Error("Invalid or oversized PNG dimensions");
    const bytes=Buffer.alloc(Number(before.size));header.copy(bytes);let offset=33;
    while(offset<bytes.length){const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("PNG changed during read");offset+=bytesRead;}
    const after=await file.stat({bigint:true});
    if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("PNG changed during read");
    return {bytes,width,height};
  }finally{await file.close();}
}
export async function comparePng(a,b,options,{decodePng}={}){
  const reference=await readPng(a),target=await readPng(b);
  const decode=decodePng??(await import("pngjs")).PNG.sync.read;
  const image=({bytes,width,height})=>{const decoded=decode(bytes);if(decoded?.width!==width||decoded?.height!==height)throw Error("PNG decoded dimensions mismatch");return decoded;};
  return pixels(image(reference),image(target),options);
}
