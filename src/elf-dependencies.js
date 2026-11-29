import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
const MAX=64*1024*1024;
export function elfDependencies(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<16||bytes.length>MAX||bytes[0]!==127||bytes[1]!==69||bytes[2]!==76||bytes[3]!==70||![1,2].includes(bytes[4])||![1,2].includes(bytes[5])||bytes[6]!==1)throw Error("Invalid ELF identification");
  const wide=bytes[4]===2,le=bytes[5]===1,v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),hs=wide?64:52,ps=wide?56:32,ds=wide?16:8;
  if(bytes.length<hs)throw Error("Truncated ELF header");
  const u16=o=>v.getUint16(o,le),u32=o=>v.getUint32(o,le),word=o=>wide?v.getBigUint64(o,le):BigInt(u32(o));
  const bound=(offset,size)=>{if(offset<0n||size<0n||offset+size>BigInt(bytes.length))throw Error("ELF range outside file");return Number(offset);};
  if(u32(20)!==1||u16(wide?52:40)!==hs)throw Error("Invalid ELF header");
  const offset=word(wide?32:28),entry=u16(wide?54:42),count=u16(wide?56:44);
  const result={schemaVersion:1,provider:"rex-elf-dependencies",format:"ELF",bits:wide?64:32,byteOrder:le?"little":"big",dynamicTable:"absent",needed:[],soname:null,scope:"direct DT_NEEDED declarations only; no library resolution, indirect dependencies, runtime loading or execution"};
  if(count===0){if(offset!==0n)throw Error("Inconsistent program header table");return result;}
  if(count>4096||entry!==ps||offset===0n)throw Error("Unsupported program header table");
  const base=bound(offset,BigInt(count*entry)),loads=[],dynamics=[];
  for(let i=0;i<count;i++){
    const p=base+i*entry,type=u32(p),fileOffset=word(p+(wide?8:4)),address=word(p+(wide?16:8)),fileSize=word(p+(wide?32:16)),memSize=word(p+(wide?40:20));
    if(type!==1&&type!==2)continue;
    bound(fileOffset,fileSize);if(fileSize>memSize)throw Error("Invalid segment size");
    const segment={fileOffset,address,fileSize};(type===1?loads:dynamics).push(segment);
  }
  if(!dynamics.length)return result;
  if(dynamics.length!==1)throw Error("Ambiguous dynamic table");
  const d=dynamics[0],n=d.fileSize/BigInt(ds);if(d.fileSize%BigInt(ds)||n<1n||n>16384n)throw Error("Invalid dynamic table size");
  const mapped=(address,size)=>{const matches=loads.filter(l=>address>=l.address&&address-l.address+size<=l.fileSize).map(l=>l.fileOffset+address-l.address);if(!matches.length||new Set(matches).size!==1)throw Error("Unmapped or ambiguous virtual address");return bound(matches[0],size);};
  const start=bound(d.fileOffset,d.fileSize);if(mapped(d.address,d.fileSize)!==start)throw Error("Dynamic segment mapping mismatch");
  let strtab,strsz,soname,terminated=false;const needed=[];
  for(let i=0;i<Number(n);i++){
    const p=start+i*ds,tag=word(p),value=word(p+(wide?8:4));
    if(tag===0n){terminated=true;break;}
    if(tag===1n){if(needed.length>=1000)throw Error("Dependency limit exceeded");needed.push(value);}
    if(tag===5n){if(strtab!==undefined)throw Error("Duplicate DT_STRTAB");strtab=value;}
    if(tag===10n){if(strsz!==undefined)throw Error("Duplicate DT_STRSZ");strsz=value;}
    if(tag===14n){if(soname!==undefined)throw Error("Duplicate DT_SONAME");soname=value;}
  }
  if(!terminated)throw Error("Unterminated dynamic table");
  if((strtab===undefined)!==(strsz===undefined)||((needed.length||soname!==undefined)&&strtab===undefined))throw Error("Missing dynamic string table");
  if(strtab!==undefined){
    if(strsz<1n||strsz>8n*1024n*1024n)throw Error("Invalid dynamic string table size");
    const pos=mapped(strtab,strsz),strings=bytes.subarray(pos,pos+Number(strsz)),decoder=new TextDecoder("utf-8",{fatal:true});
    const name=o=>{if(o>=strsz)throw Error("Invalid dynamic string offset");const i=Number(o),end=strings.indexOf(0,i);if(end<=i||end-i>1024)throw Error("Invalid dynamic string");return decoder.decode(strings.subarray(i,end));};
    result.needed=needed.map(name);result.soname=soname===undefined?null:name(soname);
  }
  result.dynamicTable="present";return result;
}
export async function inspectElfDependencies(path){
  const f=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{const before=await f.stat({bigint:true});if(!before.isFile()||before.size>BigInt(MAX))throw Error("Expected regular ELF file <=64 MiB");const bytes=Buffer.alloc(Number(before.size));let offset=0;while(offset<bytes.length){const {bytesRead}=await f.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("ELF file changed during read");offset+=bytesRead;}const after=await f.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("ELF file changed during read");return {...elfDependencies(bytes),artifactSha256:createHash("sha256").update(bytes).digest("hex"),fileSizeBytes:bytes.length};}finally{await f.close();}
}
