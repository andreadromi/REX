import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {captureRuntime} from "../src/runtime.js";
import {runtimeContract} from "../src/runtime-contract.js";
import {verifyContract} from "../src/contract.js";
import {initMission,recordMission,missionStatus} from "../src/mission-session.js";
const example={schemaVersion:1,provenance:{executableSha256:"a".repeat(64),platform:"linux",arch:"x64",environment:"minimal C locale, UTC, new working directory per case"},cases:[{id:"one",input:{args:["3"]},status:"observed",output:{exitCode:0,stdoutBase64:"Ng==",stderrBase64:""}}]};
test("different executable identities may produce equivalent measured outputs",()=>{
 const a=runtimeContract(example),b=runtimeContract({...example,provenance:{...example.provenance,executableSha256:"b".repeat(64)}});
 assert.equal(verifyContract(a,b).pass,true);
 assert.equal(verifyContract(a,runtimeContract({...example,provenance:{...example.provenance,arch:"arm64"}})).pass,false);
});
test("unknown baseline never qualifies and invalid output rejected",()=>{
 const {output,...unobserved}=example.cases[0];
 const unknown=runtimeContract({...example,cases:[{...unobserved,status:"unknown"}]});assert.equal(verifyContract(unknown,unknown).pass,false);
 assert.throws(()=>runtimeContract({...example,cases:[{...example.cases[0],output:{...example.cases[0].output,stdoutBase64:"?"}}]}),/Invalid observed/);
});
test("real runtime capture flows through persistent mission, correction and regression",{skip:!["linux","darwin"].includes(process.platform)},async()=>{
 const root=await mkdtemp(join(tmpdir(),"rex-e2e-"));
 try{
  async function capture(name,multiplier){
   const executable=join(root,name),source=`#!${process.execPath}\nprocess.stdout.write(String(Number(process.argv[2])*${multiplier}));\n`;
   await writeFile(executable,source,{mode:0o700});
   const executableSha256=createHash("sha256").update(source).digest("hex");
   return runtimeContract(await captureRuntime({schemaVersion:1,approved:true,executable,executableSha256,cases:[{id:"one",args:["3"]},{id:"two",args:["9"]}]}));
  }
  const reference=await capture("reference",2),wrong=await capture("wrong",3),fixed=await capture("fixed",2),dir=join(root,"mission");
  await initMission(dir,{schemaVersion:1,reference});
  assert.equal((await recordMission(dir,{target:wrong})).decision,"correct");
  assert.equal((await recordMission(dir,{target:fixed})).decision,"complete_within_scope");
  assert.equal((await missionStatus(dir)).pass,true);
  const regression=await recordMission(dir,{target:wrong});assert.equal(regression.decision,"repair_regression");assert.equal(regression.pass,false);
 }finally{await rm(root,{recursive:true,force:true});}
});
