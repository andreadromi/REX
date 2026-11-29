import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
import {elfStructure} from "./elf.js";
import {machoStructure} from "./macho.js";
const MAX=64*1024*1024;
const digest=bytes=>createHash("sha256").update(bytes).digest("hex");
function view(bytes,min){
  if(!(bytes instanceof Uint8Array)||bytes.length<min||bytes.length>MAX)throw Error("Invalid or oversized native input");
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
}
export function peStructure(bytes){
  const v=view(bytes,64),u16=o=>v.getUint16(o,true),u32=o=>v.getUint32(o,true);
  const check=(o,n)=>{if(o<0||n<0||o+n>bytes.length)throw Error("PE range outside file");};
  if(u16(0)!==0x5a4d)throw Error("Invalid DOS magic");
  const p=u32(60);if(p<64)throw Error("Invalid PE header offset");check(p,24);
  if(u32(p)!==0x4550)throw Error("Invalid PE signature");
  const machine=u16(p+4),count=u16(p+6),optionalSize=u16(p+20),flags=u16(p+22),o=p+24;
  if(!count||count>96)throw Error("Unsupported PE section count");
  check(o,optionalSize);if(optionalSize<2)throw Error("Missing PE optional header");
  const magic=u16(o),wide=magic===0x20b;if(!wide&&magic!==0x10b)throw Error("Unsupported PE optional header");
  const fixed=wide?112:96;if(optionalSize<fixed)throw Error("Truncated PE optional header");
  const directoryCount=u32(o+fixed-4);if(directoryCount>16||fixed+directoryCount*8>optionalSize)throw Error("Invalid PE data-directory count");
  const start=o+optionalSize;check(start,count*40);
  const headerSize=u32(o+60);if(headerSize<start+count*40||headerSize>bytes.length)throw Error("Invalid PE header size");
  const sections=[],ranges=[],decoder=new TextDecoder("utf-8",{fatal:true});
  for(let i=0;i<count;i++){
    const q=start+i*40,raw=bytes.subarray(q,q+8),zero=raw.indexOf(0),size=u32(q+16),offset=u32(q+20);
    if(size){if(offset<headerSize)throw Error("PE section overlaps headers");check(offset,size);ranges.push([offset,offset+size]);}
    sections.push({name:decoder.decode(zero<0?raw:raw.subarray(0,zero)),virtualSizeBytes:u32(q+8),rawSizeBytes:size,flags:u32(q+36),fileBacked:size>0});
  }
  ranges.sort((a,b)=>a[0]-b[0]);for(let i=1;i<ranges.length;i++)if(ranges[i][0]<ranges[i-1][1])throw Error("Overlapping PE raw sections");
  const clr=directoryCount>14?{rva:u32(o+fixed+14*8),size:u32(o+fixed+14*8+4)}:null;
  return {schemaVersion:1,provider:"rex-pe",format:"PE",bits:wide?64:32,machine,flags,sections,clrDirectoryPresent:!!clr&&clr.rva!==0&&clr.size!==0,scope:"PE header and section metadata; CLR directory presence is a hint, not validated managed code"};
}
export function universalStructure(bytes){
  const v=view(bytes,8),magic=v.getUint32(0);
  if(![0xcafebabe,0xbebafeca,0xcafebabf,0xbfbafeca].includes(magic))throw Error("Not a universal Mach-O signature");
  const le=[0xbebafeca,0xbfbafeca].includes(magic),wide=[0xcafebabf,0xbfbafeca].includes(magic),count=v.getUint32(4,le),entry=wide?32:20;
  if(!count||count>16||8+count*entry>bytes.length)throw Error("Invalid universal slice table");
  const records=[],seen=new Set();
  for(let i=0;i<count;i++){
    const p=8+i*entry,cpuType=v.getUint32(p,le),cpuSubtype=v.getUint32(p+4,le),offset=wide?v.getBigUint64(p+8,le):BigInt(v.getUint32(p+8,le)),size=wide?v.getBigUint64(p+16,le):BigInt(v.getUint32(p+12,le)),align=v.getUint32(p+(wide?24:16),le);
    if(wide&&v.getUint32(p+28,le)!==0)throw Error("Invalid universal reserved field");
    if(align>26||offset<BigInt(8+count*entry)||size<28n||offset+size>BigInt(bytes.length)||offset%(1n<<BigInt(align))!==0n)throw Error("Invalid universal slice range or alignment");
    const key=cpuType+":"+cpuSubtype;if(seen.has(key))throw Error("Duplicate universal architecture");seen.add(key);
    records.push({cpuType,cpuSubtype,offset:Number(offset),size:Number(size)});
  }
  const sorted=[...records].sort((a,b)=>a.offset-b.offset);for(let i=1;i<sorted.length;i++)if(sorted[i].offset<sorted[i-1].offset+sorted[i-1].size)throw Error("Overlapping universal slices");
  const slices=records.map(r=>{const data=bytes.subarray(r.offset,r.offset+r.size),report=machoStructure(data);if(report.cpuType!==r.cpuType||report.cpuSubtype!==r.cpuSubtype)throw Error("Universal slice architecture mismatch");return {cpuType:r.cpuType,cpuSubtype:r.cpuSubtype,sizeBytes:r.size,sha256:digest(data),report};});
  return {schemaVersion:1,provider:"rex-universal",format:"Mach-O universal",slices,scope:"validated slice table and thin structural metadata only"};
}
export function nativeStructure(bytes){
  const v=view(bytes,4),magic=v.getUint32(0);
  if(magic===0x7f454c46)return elfStructure(bytes);
  if(v.getUint16(0)===0x4d5a)return peStructure(bytes);
  if([0xcafebabe,0xbebafeca,0xcafebabf,0xbfbafeca].includes(magic))return universalStructure(bytes);
  return machoStructure(bytes);
}
export async function inspectNative(path,{noFollow=false}={}){
  if(noFollow&&typeof constants.O_NOFOLLOW!=="number")throw Error("No-follow file access unsupported");
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0)|(noFollow?constants.O_NOFOLLOW:0));
  try{
    const before=await file.stat({bigint:true});if(!before.isFile()||before.size>BigInt(MAX))throw Error("Expected regular native file <=64 MiB");
    const bytes=Buffer.alloc(Number(before.size));let offset=0;
    while(offset<bytes.length){const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("Native file changed during read");offset+=bytesRead;}
    const after=await file.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Native file changed during read");
    return {...nativeStructure(bytes),artifactSha256:digest(bytes),fileSizeBytes:bytes.length};
  }finally{await file.close();}
}
