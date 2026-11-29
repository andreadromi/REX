import test from "node:test";
import assert from "node:assert/strict";
import {elfDependencyEvidence} from "../src/elf-dependency-evidence.js";
import {fuseEvidence} from "../src/fusion.js";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
test("real binary reports direct declarations and retains disagreement",{skip:process.env.REX_ELF_DEPS_TEST!=="1"},async()=>{const dir=await mkdtemp(join(tmpdir(),"rex-deps-evidence-"));try{const c=join(dir,"a.c"),exe=join(dir,"a"),obj=join(dir,"a.o");await writeFile(c,"#include <stdio.h>\nint main(void){return puts(\"fixture\");}");execFileSync("cc",[c,"-o",exe]);execFileSync("cc",["-c",c,"-o",obj]);const r=await elfDependencyEvidence(exe);assert.equal(r.fusion.allRequiredReported,true);assert.ok(r.document.observations.find(x=>x.claim==="libraries").value.length>0);const doc={...r.document,observations:[...r.document.observations,{id:"other",claim:"libraries",provider:"fixture-report",source:"test",artifactSha256:r.document.artifactSha256,status:"observed",value:["different.so"]}]};assert.equal(fuseEvidence(doc).allRequiredReported,false);assert.equal(fuseEvidence(doc).unresolved[0].status,"conflict");const o=await elfDependencyEvidence(obj);assert.equal(o.fusion.allRequiredReported,false);assert.equal(o.document.observations.find(x=>x.claim==="libraries").status,"unknown");}finally{await rm(dir,{recursive:true,force:true});}});
