import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm,symlink,stat} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
import {managedInput,collectManagedSources,managedDecompile} from "../src/managed-decompiler.js";
const dex=()=>{const b=Buffer.alloc(112);b.write("dex\n035\0");b.writeUInt32LE(b.length,32);b.writeUInt32LE(112,36);b.writeUInt32LE(0x12345678,40);return b;};
function pe(){const b=Buffer.alloc(512);b.write("MZ");b.writeUInt32LE(64,60);b.writeUInt32LE(0x4550,64);b.writeUInt16LE(1,70);b.writeUInt16LE(224,84);const o=88;b.writeUInt16LE(0x10b,o);b.writeUInt32LE(512,o+60);b.writeUInt32LE(16,o+92);b.writeUInt32LE(0x2000,o+96+14*8);b.writeUInt32LE(72,o+96+14*8+4);return b;}
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"rex-managed-test-"));try{await fn(dir);}finally{await rm(dir,{recursive:true,force:true});}}
test("input hints reject invalid DEX and unmanaged PE",()=>{assert.equal(managedInput(dex(),"jadx"),".dex");assert.equal(managedInput(pe(),"ilspy"),".dll");const b=dex();b.writeUInt32LE(0,32);assert.throws(()=>managedInput(b,"jadx"),/DEX header/);const p=pe();p.writeUInt32LE(0,88+96+14*8);assert.throws(()=>managedInput(p,"ilspy"),/CLR/);});
test("source inventory sorted, bounded and rejects symlinks",()=>fixture(async dir=>{await writeFile(join(dir,"z.java"),"class Z {}");await writeFile(join(dir,"a.java"),"class A {}");const r=await collectManagedSources(dir,{extension:".java",includeCode:true});assert.deepEqual(r.files.map(f=>f.path),["a.java","z.java"]);assert.equal(r.codeIncluded,2);assert.equal((await collectManagedSources(dir,{extension:".java"})).codeIncluded,0);await symlink(join(dir,"a.java"),join(dir,"link.java"));await assert.rejects(collectManagedSources(dir,{extension:".java"}),/output type/);}));
test("source output budget and code inclusion limits",()=>fixture(async dir=>{for(let i=0;i<6;i++)await writeFile(join(dir,i+".cs"),"a".repeat(64000));const r=await collectManagedSources(dir,{extension:".cs",includeCode:true});assert.equal(r.codeIncluded,4);await writeFile(join(dir,"huge.cs"),Buffer.alloc(1024*1024+1));await assert.rejects(collectManagedSources(dir,{extension:".cs"}),/oversized/);}));
async function launch(dir,engine,mode="ok"){
 const input=join(dir,"input"),bin=join(dir,"launcher"),marker=join(dir,"marker");const b=engine==="jadx"?dex():pe();await writeFile(input,b);
 const code="#!"+process.execPath+"\n"+`const fs=require('node:fs'),path=require('node:path');const a=process.argv.slice(2),engine=${JSON.stringify(engine)},mode=${JSON.stringify(mode)};fs.writeFileSync(${JSON.stringify(marker)},'yes');const out=a[engine==='jadx'?2:2];if(engine==='jadx'?(a[0]!=='--no-res'||a[1]!=='--output-dir-src'||a[3]!=='--threads-count'||a[4]!=='2'||!a[5].endsWith('.dex')):(a[0]!=='-p'||a[1]!=='-o'||!a[3].endsWith('.dll')))process.exit(5);if(mode==='fail')process.exit(9);if(mode==='empty')process.exit(0);fs.writeFileSync(path.join(out,engine==='jadx'?'A.java':'A.cs'),'generated');`;
 await writeFile(bin,code,{mode:0o700});return {spec:{schemaVersion:1,approved:true,engine,artifact:input,expectedSha256:createHash("sha256").update(b).digest("hex"),includeCode:true},options:{jadx:bin,ilspy:bin},marker};
}
test("both managed providers invoke fixed subprocess arguments and return bounded output (synthetic launchers)",async()=>{for(const engine of ["jadx","ilspy"])await fixture(async dir=>{const {spec,options}=await launch(dir,engine),r=await managedDecompile(spec,options);assert.equal(r.provider,engine);assert.equal(r.files[0].code,"generated");assert.equal(r.complete,false);});});
test("unapproved or changed inputs never launch and empty or failed outputs reject",()=>fixture(async dir=>{const {spec,options,marker}=await launch(dir,"jadx");await assert.rejects(managedDecompile({...spec,approved:false},options),/approval/);await assert.rejects(managedDecompile({...spec,expectedSha256:"0".repeat(64)},options),/digest mismatch/);await assert.rejects(stat(marker),{code:"ENOENT"});for(const mode of ["fail","empty"]){const r=await launch(dir,"jadx",mode);await assert.rejects(managedDecompile(r.spec,r.options));}}));

test("real managed decompilers recover owned fixture classes", {skip:process.env.REX_MANAGED_TEST!=="1",timeout:240000},async()=>{
 for(const [engine,artifact,expected] of [["jadx",process.env.REX_DEX_FIXTURE,"RexFixture"],["ilspy",process.env.REX_DLL_FIXTURE,"RexFixture"]]){
  const bytes=await (await import("node:fs/promises")).readFile(artifact);
  const spec={schemaVersion:1,approved:true,engine,artifact,expectedSha256:createHash("sha256").update(bytes).digest("hex"),includeCode:true};
  const report=await managedDecompile(spec);
  assert.equal(report.artifactSha256,spec.expectedSha256);
  assert.equal(report.provider,engine);
  assert.ok(report.files.some(f=>f.code?.includes(expected)&&f.code.includes("Answer")));
  await assert.rejects(managedDecompile({...spec,expectedSha256:"0".repeat(64)}),/digest mismatch/);
 }
});
