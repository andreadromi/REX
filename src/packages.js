import {open} from "node:fs/promises";
import {constants} from "node:fs";
import {createHash} from "node:crypto";
const MAX=64*1024*1024,MAX_ENTRIES=10000;
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const decoder=new TextDecoder("utf-8",{fatal:true});
const validPart=s=>typeof s==="string"&&s.length>0&&s.length<=255&&s!=="."&&s!==".."&&!/[\\/\x00-\x1f\x7f:]/.test(s);
function safePath(s){return typeof s==="string"&&s.length<=1024&&s.split("/").every(validPart);}
function view(b,min){if(!(b instanceof Uint8Array)||b.length<min||b.length>MAX)throw Error("Invalid package size");return new DataView(b.buffer,b.byteOffset,b.byteLength);}
export function asarInventory(bytes){
 const v=view(bytes,16),size=v.getUint32(4,true),payload=v.getUint32(8,true),length=v.getUint32(12,true);
 if(v.getUint32(0,true)!==4||size<8||size>8*1024*1024||size+8>bytes.length||payload!==size-4||length>payload-4||4+Math.ceil(length/4)*4!==payload)throw Error("Invalid ASAR header framing");
 const root=JSON.parse(decoder.decode(bytes.subarray(16,16+length)));
 if(!obj(root)||!obj(root.files))throw Error("Invalid ASAR root");
 const entries=[],stack=[{files:root.files,prefix:"",depth:0}],ranges=[];let visited=0;
 while(stack.length){const {files,prefix,depth}=stack.pop();if(depth>64)throw Error("ASAR nesting limit");
  for(const [name,n] of Object.entries(files)){
   const path=prefix+name;if(++visited>MAX_ENTRIES||!validPart(name)||!safePath(path)||!obj(n))throw Error("Invalid ASAR entry or entry limit");
   if(Object.hasOwn(n,"files")){if(!obj(n.files)||Object.hasOwn(n,"link")||Object.hasOwn(n,"size")||Object.hasOwn(n,"offset"))throw Error("Invalid ASAR directory");entries.push({path,kind:"directory"});stack.push({files:n.files,prefix:path+"/",depth:depth+1});continue;}
   if(Object.hasOwn(n,"link")){if(typeof n.link!=="string"||n.link.length>1024||Object.hasOwn(n,"offset")||Object.hasOwn(n,"size"))throw Error("Invalid ASAR link");entries.push({path,kind:"link"});continue;}
   if(!Number.isSafeInteger(n.size)||n.size<0)throw Error("Invalid ASAR file size");
   if(n.unpacked===true){entries.push({path,kind:"external",sizeBytes:n.size});continue;}
   if(typeof n.offset!=="string"||!/^\d{1,16}$/.test(n.offset))throw Error("Invalid ASAR offset");
   const offset=Number(n.offset),start=8+size+offset;if(!Number.isSafeInteger(offset)||offset>bytes.length||n.size>bytes.length-start||start>bytes.length)throw Error("ASAR file outside archive");
   if(n.size)ranges.push([start,start+n.size]);entries.push({path,kind:"file",sizeBytes:n.size});
  }
 }
 ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);for(let i=1;i<ranges.length;i++){const a=ranges[i-1],b=ranges[i];if(b[0]<a[1]&&(a[0]!==b[0]||a[1]!==b[1]))throw Error("Overlapping ASAR file ranges");}
 entries.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 return {schemaVersion:1,provider:"rex-asar",format:"ASAR",entries,signals:{packageJson:entries.some(e=>e.path==="package.json"&&e.kind==="file"),externalEntries:entries.filter(e=>e.kind==="external").length},scope:"archive inventory only; no extraction, link resolution, content integrity or code analysis"};
}
export function zipInventory(bytes){
 const v=view(bytes,22),u16=o=>v.getUint16(o,true),u32=o=>v.getUint32(o,true);let end=-1;
 for(let p=bytes.length-22;p>=Math.max(0,bytes.length-65557);p--)if(u32(p)===0x06054b50&&p+22+u16(p+20)===bytes.length){end=p;break;}
 if(end<0)throw Error("ZIP end record missing");
 const count=u16(end+10),size=u32(end+12),start=u32(end+16);
 if(u16(end+4)||u16(end+6)||u16(end+8)!==count||count>MAX_ENTRIES||start+size!==end)throw Error("Unsupported ZIP spanning, ZIP64 or central directory bounds");
 const entries=[],seen=new Set();let p=start;
 for(let i=0;i<count;i++){
  if(p+46>end||u32(p)!==0x02014b50)throw Error("Invalid ZIP central entry");
  const flags=u16(p+8),method=u16(p+10),compressed=u32(p+20),sizeBytes=u32(p+24),n=u16(p+28),extra=u16(p+30),comment=u16(p+32),offset=u32(p+42),next=p+46+n+extra+comment;
  if(next>end||!n||u16(p+34)!==0||[compressed,sizeBytes,offset].includes(0xffffffff))throw Error("Unsupported ZIP entry or bounds");
  const raw=bytes.subarray(p+46,p+46+n);if(!(flags&0x800)&&raw.some(x=>x>127))throw Error("Unsupported ZIP legacy filename encoding");
  const name=decoder.decode(raw),directory=name.endsWith("/"),path=directory?name.slice(0,-1):name;
  if(!safePath(path)||seen.has(path))throw Error("Invalid or duplicate ZIP path");seen.add(path);
  if(offset+30>start||u32(offset)!==0x04034b50)throw Error("Invalid ZIP local header");
  const localName=u16(offset+26),localExtra=u16(offset+28),data=offset+30+localName+localExtra;
  if(data>start||compressed>start-data||localName!==n||!raw.every((x,j)=>x===bytes[offset+30+j])||u16(offset+6)!==flags||u16(offset+8)!==method)throw Error("Inconsistent ZIP local entry");
  entries.push({path,kind:directory?"directory":"file",sizeBytes,compressedBytes:compressed,method,encrypted:!!(flags&1)});p=next;
 }
 if(p!==end)throw Error("ZIP directory size mismatch");
 entries.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
 const has=s=>entries.some(e=>e.path===s&&e.kind==="file"),dex=entries.filter(e=>e.kind==="file"&&/^classes(?:[2-9]|[1-9][0-9]+)?\.dex$/.test(e.path)).map(e=>e.path);
 const manifest=has("AndroidManifest.xml");
 return {schemaVersion:1,provider:"rex-zip",format:"ZIP",entries,signals:{androidManifest:manifest,dexFiles:dex,apkCandidate:manifest&&dex.length>0},scope:"central directory metadata and local header consistency only; no decompression, CRC, APK signature or DEX validation"};
}
export async function inspectPackage(path,format){
 const parse=format==="asar"?asarInventory:format==="zip"?zipInventory:null;if(!parse)throw Error("Specify asar or zip");
 const file=await open(path,constants.O_RDONLY|(constants.O_NONBLOCK??0));
 try{const before=await file.stat({bigint:true});if(!before.isFile()||before.size>BigInt(MAX))throw Error("Expected regular package <=64 MiB");const bytes=Buffer.alloc(Number(before.size));let offset=0;
 while(offset<bytes.length){const {bytesRead}=await file.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("Package changed during read");offset+=bytesRead;}
 const after=await file.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("Package changed during read");
 return {...parse(bytes),artifactSha256:createHash("sha256").update(bytes).digest("hex"),fileSizeBytes:bytes.length};}finally{await file.close();}
}
