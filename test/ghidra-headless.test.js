import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {ghidraHeadless} from "../src/ghidra-headless.js";
async function fixture(fn,mode="valid"){
  const root=await mkdtemp(join(tmpdir(),"rex-fake-ghidra-"));
  try{const home=join(root,"ghidra"),support=join(home,"support"),artifact=join(root,"artifact"),marker=join(root,"marker");await mkdir(support,{recursive:true});const bytes=Buffer.from("synthetic trusted fixture"),expectedSha256=createHash("sha256").update(bytes).digest("hex");await writeFile(artifact,bytes);
    const launcher=join(support,"analyzeHeadless");await writeFile(launcher,"#!"+process.execPath+"\n"+`const fs=require('node:fs'),crypto=require('node:crypto');const a=process.argv.slice(2);fs.writeFileSync(${JSON.stringify(marker)},process.cwd());if(a[1]!=='rex'||a[2]!=='-import'||a[4]!=='-scriptPath'||a[6]!=='-postScript'||a[7]!=='RexExport.java'||a[9]!=='-analysisTimeoutPerFile'||a[11]!=='-readOnly')process.exit(7);if(${JSON.stringify(mode)}==='fail')process.exit(9);const sha=crypto.createHash('sha256').update(fs.readFileSync(a[3])).digest('hex');if(${JSON.stringify(mode)}==='missing')process.exit(0);fs.writeFileSync(a[8],JSON.stringify({schemaVersion:1,producer:'Ghidra RexExport',program:{name:'fixture',language:'x86',format:'ELF',sha256:${JSON.stringify(mode)}==='mismatch'?'0'.repeat(64):sha},truncated:false,functions:[{id:'a',name:'main',external:false}],calls:[]}));`,{mode:0o700});
    await fn({schemaVersion:1,approved:true,artifact,expectedSha256},{home},marker);
  }finally{await rm(root,{recursive:true,force:true});}
}
test("headless subprocess protocol, digest and graph with synthetic launcher",()=>fixture(async(spec,options,marker)=>{const r=await ghidraHeadless(spec,options);assert.equal(r.artifactSha256,spec.expectedSha256);assert.equal(r.map.coverage.functions,1);assert.equal(r.map.coverage.complete,false);await stat(marker);}));
test("approval and digest mismatch fail before invoking launcher",()=>fixture(async(spec,options,marker)=>{await assert.rejects(ghidraHeadless({...spec,approved:false},options),/approval/);await assert.rejects(ghidraHeadless({...spec,expectedSha256:"0".repeat(64)},options),/digest mismatch/);await assert.rejects(stat(marker),{code:"ENOENT"});}));
test("failed process, absent export and mismatched export never return success",async()=>{for(const mode of ["fail","missing","mismatch"])await fixture(async(spec,options)=>{await assert.rejects(ghidraHeadless(spec,options));},mode);});
