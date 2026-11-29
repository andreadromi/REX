import test from "node:test";
import assert from "node:assert/strict";
import {machoStructure,inspectMacho} from "../src/macho.js";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
function empty(wide,le){const b=new Uint8Array(wide?32:28),v=new DataView(b.buffer);v.setUint32(0,wide?0xfeedfacf:0xfeedface,le);v.setUint32(4,7,le);v.setUint32(12,1,le);return b;}
test("thin headers in both classes and byte orders",()=>{for(const wide of [false,true])for(const le of [false,true]){const r=machoStructure(empty(wide,le));assert.equal(r.bits,wide?64:32);assert.equal(r.byteOrder,le?"little":"big");assert.equal(r.segments.length,0);}});
test("truncated and universal inputs rejected explicitly",()=>{assert.throws(()=>machoStructure(empty(true,true).subarray(0,20)),/Truncated/);assert.throws(()=>machoStructure(Uint8Array.of(0xca,0xfe,0xba,0xbe)),/slice-aware/);});
test("command bounds and size checked",()=>{const b=Buffer.concat([empty(true,true),Buffer.alloc(8)]);b.writeUInt32LE(1,16);b.writeUInt32LE(8,20);b.writeUInt32LE(0,36);assert.throws(()=>machoStructure(b),/command size/);b.writeUInt32LE(16,36);assert.throws(()=>machoStructure(b),/bounds/);b.writeUInt32LE(0,16);assert.throws(()=>machoStructure(b),/mismatch/);});
test("dylib metadata and malformed name offsets",()=>{const b=Buffer.concat([empty(true,true),Buffer.alloc(32)]);b.writeUInt32LE(1,16);b.writeUInt32LE(32,20);b.writeUInt32LE(12,32);b.writeUInt32LE(32,36);b.writeUInt32LE(24,40);b.write("lib.dyl",56);assert.equal(machoStructure(b).libraries[0].name,"lib.dyl");b.writeUInt32LE(8,40);assert.throws(()=>machoStructure(b),/name offset/);});
test("real Apple ARM64 and x86_64 object fixtures agree with LLVM",{skip:process.env.REX_MACHO_TEST!=="1"},async()=>{const dir=await mkdtemp(join(tmpdir(),"rex-macho-"));try{const c=join(dir,"fixture.c");await writeFile(c,"int g=7; int z; int f(void){return g+z;}\n");for(const arch of ["arm64","x86_64"]){const out=join(dir,arch+".o");execFileSync("clang",["-target",arch+"-apple-macos11","-c",c,"-o",out]);const r=await inspectMacho(out),raw=await readFile(out);assert.equal(r.artifactSha256,createHash("sha256").update(raw).digest("hex"));const independent=execFileSync("llvm-objdump",["--macho","--section-headers",out],{encoding:"utf8"});for(const name of ["__text","__data"]){assert.ok(r.segments.some(s=>s.sections.some(x=>x.name===name)));assert.ok(independent.includes(name));}const damaged=Buffer.from(raw);damaged.writeUInt32LE(0xffffffff,36);assert.throws(()=>machoStructure(damaged));}await assert.rejects(inspectMacho(dir),/regular/);}finally{await rm(dir,{recursive:true,force:true});}});
