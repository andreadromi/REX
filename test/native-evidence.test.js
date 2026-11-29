import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
import {nativeEvidence} from "../src/native-evidence.js";
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"rex-native-evidence-"));try{await fn(dir);}finally{await rm(dir,{recursive:true,force:true});}}
const bareElf=()=>{const b=Buffer.alloc(64);b.set([127,69,76,70,2,1,1]);b.writeUInt16LE(62,18);b.writeUInt32LE(1,20);b.writeUInt16LE(64,52);return b;};
test("missing section table is unknown, not observed empty",()=>fixture(async dir=>{const file=join(dir,"elf"),raw=bareElf();await writeFile(file,raw);const r=await nativeEvidence(file);assert.equal(r.document.artifactSha256,createHash("sha256").update(raw).digest("hex"));assert.equal(r.fusion.allRequiredReported,false);assert.equal(r.fusion.claims.find(c=>c.claim==="sections").status,"unknown");}));
test("unsupported and arbitrary requested claims remain unknown",()=>fixture(async dir=>{const file=join(dir,"elf");await writeFile(file,bareElf());const r=await nativeEvidence(file,{required:["architecture","libraries","behavior"]});assert.equal(r.fusion.allRequiredReported,false);assert.deepEqual(r.fusion.unresolved.map(x=>x.claim),["behavior","libraries"]);await assert.rejects(nativeEvidence(file,{required:[]}));}));
test("real compiled fixture produces measured artifact-scoped evidence",{skip:process.env.REX_NATIVE_TEST!=="1"},()=>fixture(async dir=>{const c=join(dir,"f.c"),bin=join(dir,"f");await writeFile(c,"int main(void){return 0;}\n");execFileSync("cc",[c,"-o",bin]);const r=await nativeEvidence(bin);assert.equal(r.fusion.allRequiredReported,true);assert.ok(r.document.observations.every(o=>o.artifactSha256===r.document.artifactSha256));const section=r.document.observations.find(o=>o.claim==="sections");assert.ok(section.value.some(s=>s.name===".text"));}));
