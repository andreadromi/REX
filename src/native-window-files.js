import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {nativeWindowBundle} from "./native-window.js";
async function boundedRead(path,limit){
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const before=await f.stat({bigint:true});
    if(!before.isFile()||before.size>BigInt(limit))throw Error("Invalid or oversized capture file");
    const bytes=Buffer.alloc(Number(before.size));let offset=0;
    while(offset<bytes.length){const {bytesRead}=await f.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("Capture file changed during read");offset+=bytesRead;}
    const after=await f.stat({bigint:true});
    if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Capture file changed during read");
    return bytes;
  }finally{await f.close();}
}
export async function nativeWindowFiles(spec,{decodePng}={}){
  if(!spec||spec.approved!==true||!["axPath","beforePath","afterPath","pngPath"].every(k=>typeof spec[k]==="string"&&spec[k].length>0))throw Error("Explicit approval and four capture file paths required");
  const json=async path=>JSON.parse((await boundedRead(path,4*1024*1024)).toString("utf8"));
  const [ax,before,after,png]=await Promise.all([json(spec.axPath),json(spec.beforePath),json(spec.afterPath),boundedRead(spec.pngPath,16*1024*1024)]);
  if(png.length<24||png.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||png.readUInt32BE(8)!==13||png.toString("ascii",12,16)!=="IHDR")throw Error("Invalid PNG header");
  const width=png.readUInt32BE(16),height=png.readUInt32BE(20);
  if(!width||!height||width*height>4000000)throw Error("Invalid or oversized PNG dimensions");
  const decode=decodePng??(await import("pngjs")).PNG.sync.read,image=decode(png);
  if(image.width!==width||image.height!==height)throw Error("PNG decoded dimensions mismatch");
  return nativeWindowBundle({pid:spec.pid,windowId:spec.windowId,ax,before,after,image,excludedKinds:spec.excludedKinds,additionalScenarios:spec.additionalScenarios});
}
