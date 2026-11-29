import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {elfStructure,inspectElf} from "../src/elf.js";
function fixture({wide=true,le=true}={}){
  const h=wide?64:52,s=wide?64:40,bytes=new Uint8Array(h+s*3+12),v=new DataView(bytes.buffer);
  bytes.set([127,69,76,70,wide?2:1,le?1:2,1]);
  const u16=(o,x)=>v.setUint16(o,x,le),u32=(o,x)=>v.setUint32(o,x,le),word=(o,x)=>wide?v.setBigUint64(o,BigInt(x),le):u32(o,x);
  u16(16,1);u16(18,wide?62:3);u32(20,1);word(wide?40:32,h);u16(wide?52:40,h);u16(wide?58:46,s);u16(wide?60:48,3);u16(wide?62:50,1);
  const section=(i,name,type,offset,size)=>{const o=h+i*s;u32(o,name);u32(o+4,type);word(o+(wide?24:16),offset);word(o+(wide?32:20),size);};
  section(1,1,3,h+s*3,12);section(2,7,8,0,1000);
  bytes.set(Buffer.from("\0names\0.bss\0"),h+s*3);return bytes;
}
test("32/64-bit and little/big endian metadata",()=>{for(const wide of [true,false])for(const le of [true,false]){const r=elfStructure(fixture({wide,le}));assert.equal(r.bits,wide?64:32);assert.equal(r.byteOrder,le?"little":"big");assert.equal(r.sections[1].name,".bss");assert.equal(r.sections[1].fileBacked,false);assert.equal(r.sections[1].sizeBytes,"1000");}});
test("reject truncated and invalid inputs",()=>{assert.throws(()=>elfStructure(new Uint8Array(0)));assert.throws(()=>elfStructure(fixture().subarray(0,60)),/Truncated/);assert.throws(()=>elfStructure(fixture().subarray(0,100)),/outside file/);});
test("reject out-of-range string offset",()=>{const b=fixture();new DataView(b.buffer).setUint32(192,999,true);assert.throws(()=>elfStructure(b),/name offset/);});
test("extended section count and string index handled",()=>{const b=fixture(),v=new DataView(b.buffer);v.setUint16(60,0,true);v.setUint16(62,65535,true);v.setBigUint64(96,3n,true);v.setUint32(104,1,true);assert.equal(elfStructure(b).sections.length,2);});
test("stripped section table explicitly absent",()=>{const b=fixture(),v=new DataView(b.buffer);v.setBigUint64(40,0n,true);v.setUint16(60,0,true);v.setUint16(62,0,true);assert.equal(elfStructure(b).sectionTable,"absent");});
test("file-backed section outside file rejected",()=>{const b=fixture(),v=new DataView(b.buffer);v.setUint32(196,1,true);v.setBigUint64(216,999999n,true);assert.throws(()=>elfStructure(b),/outside file/);});
test("real ELF compiled fixture agrees with readelf and digest",{skip:process.env.REX_ELF_TEST!=="1"},async()=>{const dir=await mkdtemp(join(tmpdir(),"rex-elf-"));try{const source=join(dir,"fixture.c"),binary=join(dir,"fixture");await writeFile(source,"int main(void){return 0;}\n");execFileSync("cc",[source,"-o",binary]);const r=await inspectElf(binary),raw=await readFile(binary);assert.equal(r.artifactSha256,createHash("sha256").update(raw).digest("hex"));const independently=execFileSync("readelf",["-SW",binary],{encoding:"utf8"});for(const name of [".text",".data",".bss",".shstrtab"]){assert.ok(r.sections.some(s=>s.name===name));assert.ok(independently.includes(name));}assert.equal(r.sections.find(s=>s.name===".bss").fileBacked,false);await assert.rejects(inspectElf(dir),/regular/);}finally{await rm(dir,{recursive:true,force:true});}});
