import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
const MAX=64*1024*1024;
export function machoStructure(bytes){
  if(!(bytes instanceof Uint8Array)||bytes.length<4||bytes.length>MAX)throw Error("Invalid Mach-O input size");
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),magic=v.getUint32(0);
  if([0xcafebabe,0xbebafeca,0xcafebabf,0xbfbafeca].includes(magic))throw Error("Universal Mach-O requires a slice-aware parser");
  if(![0xfeedface,0xcefaedfe,0xfeedfacf,0xcffaedfe].includes(magic))throw Error("Unsupported Mach-O magic");
  const wide=[0xfeedfacf,0xcffaedfe].includes(magic),le=[0xcefaedfe,0xcffaedfe].includes(magic),header=wide?32:28;
  if(bytes.length<header)throw Error("Truncated Mach-O header");
  const u32=o=>v.getUint32(o,le),word=o=>wide?v.getBigUint64(o,le):BigInt(u32(o));
  const check=(o,n,end=bytes.length)=>{if(!Number.isSafeInteger(o)||!Number.isSafeInteger(n)||o<0||n<0||o+n>end)throw Error("Mach-O data outside bounds");};
  const fileRange=(o,n)=>{if(o+n>BigInt(bytes.length))throw Error("Mach-O file range outside input");};
  const decoder=new TextDecoder("utf-8",{fatal:true});
  const name=(o,n)=>{check(o,n);const data=bytes.subarray(o,o+n),z=data.indexOf(0);return decoder.decode(z<0?data:data.subarray(0,z));};
  const count=u32(16),size=u32(20);if(count>4096||size>16*1024*1024)throw Error("Mach-O load-command limit exceeded");
  check(header,size);const end=header+size,segments=[],libraries=[];let o=header,sectionCount=0;
  const dylibCommands=new Set([0xc,0x18,0x80000018,0x8000001f,0x20,0x80000023]);
  for(let i=0;i<count;i++){
    check(o,8,end);const type=u32(o),length=u32(o+4);if(length<8||length%(wide?8:4)!==0)throw Error("Invalid Mach-O load-command size");check(o,length,end);
    if(type===1||type===0x19){
      if(type!==(wide?0x19:1))throw Error("Mach-O segment class mismatch");
      const fixed=wide?72:56,entry=wide?80:68;check(o,fixed,o+length);
      const fileOffset=word(o+(wide?40:32)),fileSize=word(o+(wide?48:36)),n=u32(o+(wide?64:48));
      if(n>4096||sectionCount+n>4096||fixed+n*entry!==length)throw Error("Invalid Mach-O section count");
      fileRange(fileOffset,fileSize);sectionCount+=n;const sections=[];
      for(let j=0;j<n;j++){
        const p=o+fixed+j*entry,sz=word(p+(wide?40:36)),off=BigInt(u32(p+(wide?48:40))),flags=u32(p+(wide?64:56)),kind=flags&255,backed=![1,12,18].includes(kind);
        if(backed&&sz>0n){fileRange(off,sz);if(off<fileOffset||off+sz>fileOffset+fileSize)throw Error("Mach-O section outside segment file range");}
        sections.push({name:name(p,16),segment:name(p+16,16),sizeBytes:sz.toString(),fileBacked:backed,type:kind});
      }
      segments.push({name:name(o+8,16),fileSizeBytes:fileSize.toString(),sections});
    }else if(dylibCommands.has(type)){
      check(o,24,o+length);const offset=u32(o+8);if(offset<24||offset>=length)throw Error("Invalid dylib name offset");
      const data=bytes.subarray(o+offset,o+length),z=data.indexOf(0);if(z<1||z>4096)throw Error("Invalid dylib name");libraries.push({name:decoder.decode(data.subarray(0,z)),command:type});
    }
    o+=length;
  }
  if(o!==end)throw Error("Mach-O load-command size mismatch");
  return {schemaVersion:1,provider:"rex-macho",format:"Mach-O",bits:wide?64:32,byteOrder:le?"little":"big",cpuType:u32(4),cpuSubtype:u32(8),fileType:u32(12),loadCommandCount:count,segments,libraries,scope:"thin Mach-O structural metadata only; no disassembly, execution or signature validation"};
}
export async function inspectMacho(path){
  const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
  try{
    const before=await file.stat({bigint:true});if(!before.isFile()||before.size>BigInt(MAX))throw Error("Expected regular Mach-O file <=64 MiB");
    const bytes=Buffer.alloc(Number(before.size));let o=0;
    while(o<bytes.length){const {bytesRead}=await file.read(bytes,o,bytes.length-o,o);if(!bytesRead)throw Error("Mach-O file changed during read");o+=bytesRead;}
    const after=await file.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Mach-O file changed during read");
    return {...machoStructure(bytes),artifactSha256:createHash("sha256").update(bytes).digest("hex"),fileSizeBytes:bytes.length};
  }finally{await file.close();}
}
