import { readFile, stat } from "node:fs/promises";
import { pixels } from "../intelligence.js";
export async function comparePng(a,b,options){
  const {PNG}=await import("pngjs");
  const load=async path=>{
    const info=await stat(path);
    if(!info.isFile()||info.size>64000000)throw new Error("PNG must be a regular file <=64 MB");
    const bytes=await readFile(path);
    if(bytes.length<24||bytes.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||bytes.toString("ascii",12,16)!=="IHDR"||bytes.readUInt32BE(16)*bytes.readUInt32BE(20)>16000000)throw new Error("Invalid or oversized PNG");
    return PNG.sync.read(bytes);
  };
  return pixels(await load(a),await load(b),options);
}
