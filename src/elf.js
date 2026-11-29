import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";

const MAX_BYTES=64*1024*1024;
export function elfStructure(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.byteLength>MAX_BYTES||bytes.byteLength<16)throw Error("Invalid or oversized ELF input");
  if(bytes[0]!==0x7f||bytes[1]!==69||bytes[2]!==76||bytes[3]!==70||![1,2].includes(bytes[4])||![1,2].includes(bytes[5])||bytes[6]!==1)throw Error("Unsupported ELF identification");
  const wide=bytes[4]===2,le=bytes[5]===1,v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const headerSize=wide?64:52,sectionSize=wide?64:40;
  if(bytes.length<headerSize)throw Error("Truncated ELF header");
  const u16=o=>v.getUint16(o,le),u32=o=>v.getUint32(o,le);
  const word=o=>wide?v.getBigUint64(o,le):BigInt(u32(o));
  const bounded=(offset,size)=>{if(offset<0n||size<0n||offset+size>BigInt(bytes.length))throw Error("ELF data outside file");return Number(offset);};
  if(u32(20)!==1||u16(wide?52:40)!==headerSize)throw Error("Invalid ELF header version or size");
  const shoff=word(wide?40:32),entsize=u16(wide?58:46);let count=u16(wide?60:48),names=u16(wide?62:50);
  const result={schemaVersion:1,provider:"rex-elf",format:"ELF",bits:wide?64:32,byteOrder:le?"little":"big",machine:u16(18),fileType:u16(16),sectionTable:"absent",sections:[],scope:"static section metadata only; no execution, decompilation or semantic equivalence"};
  if(shoff===0n){if(count!==0||names!==0)throw Error("Inconsistent absent section table");return result;}
  if(entsize!==sectionSize)throw Error("Unsupported section entry size");
  const first=bounded(shoff,BigInt(entsize));
  if(u32(first+4)!==0)throw Error("Invalid initial section entry");
  if(count===0){const extended=word(first+(wide?32:20));if(extended>4096n||extended===0n)throw Error("Unsupported extended section count");count=Number(extended);}
  if(names===0xffff)names=u32(first+(wide?40:24));
  if(count>4096||names>=count)throw Error("Unsupported section count or string table index");
  bounded(shoff,BigInt(count)*BigInt(entsize));
  const read=i=>{const o=first+i*entsize;return {nameOffset:u32(o),type:u32(o+4),offset:word(o+(wide?24:16)),size:word(o+(wide?32:20))};};
  const table=names===0?null:read(names);
  let strings=null;
  if(table){if(table.type!==3||table.size>8n*1024n*1024n)throw Error("Invalid or oversized section name table");const start=bounded(table.offset,table.size);strings=bytes.subarray(start,start+Number(table.size));if(!strings.length||strings[0]!==0||strings[strings.length-1]!==0)throw Error("Invalid section name table boundaries");}
  const decoder=new TextDecoder("utf-8",{fatal:true});
  for(let i=0;i<count;i++){
    const s=read(i);if(i===0)continue;
    if(s.type!==8&&s.type!==0)bounded(s.offset,s.size);
    let name=null;
    if(strings){if(s.nameOffset>=strings.length)throw Error("Invalid section name offset");const end=strings.indexOf(0,s.nameOffset);if(end<0||end-s.nameOffset>1024)throw Error("Invalid or oversized section name");try{name=decoder.decode(strings.subarray(s.nameOffset,end));}catch{throw Error("Unsupported section name encoding");}}
    else if(s.nameOffset!==0)throw Error("Section names unavailable");
    result.sections.push({index:i,name,type:s.type,sizeBytes:s.size.toString(),fileBacked:s.type!==8&&s.type!==0});
  }
  result.sectionTable="present";return result;
}

export async function inspectElf(path){
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const before=await file.stat({bigint:true});
    if(!before.isFile()||before.size>BigInt(MAX_BYTES))throw Error("Expected a regular ELF file <=64 MiB");
    const bytes=Buffer.alloc(Number(before.size));let offset=0;
    while(offset<bytes.length){const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("ELF file changed during read");offset+=bytesRead;}
    const after=await file.stat({bigint:true});
    if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("ELF file changed during read");
    return {...elfStructure(bytes),artifactSha256:createHash("sha256").update(bytes).digest("hex"),fileSizeBytes:bytes.length};
  }finally{await file.close();}
}
