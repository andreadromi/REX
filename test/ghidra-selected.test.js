import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm,readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {ghidraHeadless} from "../src/ghidra-headless.js";
async function fixture(fn,mode="valid"){
  const root=await mkdtemp(join(tmpdir(),"rex-selected-"));
  try{
    const home=join(root,"ghidra"),support=join(home,"support"),artifact=join(root,"artifact"),log=join(root,"log");await mkdir(support,{recursive:true});
    const bytes=Buffer.from("trusted synthetic fixture"),expectedSha256=createHash("sha256").update(bytes).digest("hex");await writeFile(artifact,bytes);
    const script="#!"+process.execPath+"\n"+"const fs=require('node:fs'),crypto=require('node:crypto');const a=process.argv.slice(2),mode="+JSON.stringify(mode)+",log="+JSON.stringify(log)+";"+String.raw`const sha=crypto.createHash('sha256').update(fs.readFileSync(a[3])).digest('hex');fs.appendFileSync(log,JSON.stringify(a)+'\n');if(a[7]==='RexExport.java'){fs.writeFileSync(a[8],JSON.stringify({schemaVersion:1,producer:'Ghidra RexExport',program:{name:'fixture',language:'x86',format:'ELF',sha256:sha},truncated:false,functions:[{id:'a',name:'main',external:false},{id:'b',name:'helper',external:false},{id:'c',name:'external',external:true}],calls:[{from:'a',to:'b'}]}));}else if(a[7]==='RexDecompile.java'){const ids=a.slice(9,a.indexOf('-analysisTimeoutPerFile'));fs.writeFileSync(a[8],JSON.stringify({schemaVersion:1,producer:'Ghidra RexDecompile',artifactSha256:mode==='mismatch'?'0'.repeat(64):sha,functions:ids.map((id,i)=>mode==='unknown'&&i===0?{id,status:'unknown',reason:'timeout_or_failure'}:{id,status:'observed',code:'int f(void){return 1;}'})}));}else process.exit(9);`;
    await writeFile(join(support,"analyzeHeadless"),script,{mode:0o700});
    await fn({schemaVersion:1,approved:true,artifact,expectedSha256},{home},async()=> (await readFile(log,"utf8")).trim().split("\n").map(JSON.parse));
  }finally{await rm(root,{recursive:true,force:true});}
}
test("automatic selection invokes a second bounded process and fingerprints results",()=>fixture(async(spec,options,log)=>{const r=await ghidraHeadless({...spec,decompileLimit:2},options);assert.equal(r.decompilation.coverage.observed,2);assert.equal(r.evidence.fusion.allRequiredReported,true);const calls=await log();assert.equal(calls.length,2);assert.deepEqual(calls[1].slice(9,11),["b","a"]);assert.equal(calls[0][3],calls[1][3]);assert.notEqual(calls[0][0],calls[1][0]);}));
test("explicit function selection preserves unknown evidence",()=>fixture(async(spec,options)=>{const r=await ghidraHeadless({...spec,requested:["a"]},options);assert.equal(r.decompilation.coverage.unknown,1);assert.equal(r.evidence.fusion.allRequiredReported,false);},"unknown"));
test("invalid or external selections cannot launch decompiler",()=>fixture(async(spec,options,log)=>{await assert.rejects(ghidraHeadless({...spec,requested:["-readOnly"]},options),/safe function/);await assert.rejects(ghidraHeadless({...spec,requested:["c"]},options),/internal functions/);assert.equal((await log()).length,1);}));
test("second report digest mismatch rejected",()=>fixture(async(spec,options)=>{await assert.rejects(ghidraHeadless({...spec,decompileLimit:1},options),/digest mismatch/);},"mismatch"));
