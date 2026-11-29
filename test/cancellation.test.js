import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm,readFile} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {createHash} from "node:crypto";
import {initMission,recordMission,missionStatus,missionCaptureContext} from "../src/mission-session.js";
import {nextIteration} from "../src/loop.js";
import {captureGoal,captureMissionStep} from "../src/goal-capture.js";
const target={schemaVersion:1,scenarios:[{id:"run",required:["io"],observations:{io:{schemaVersion:1,cases:[{id:"one",input:1,status:"observed",output:2}]}}}]};
async function fixture(fn){const root=await mkdtemp(join(tmpdir(),"rex-cancel-"));try{await fn(root,join(root,"mission"));}finally{await rm(root,{recursive:true,force:true});}}
test("cancelled mission cannot report completion or record new evidence",()=>fixture(async(root,dir)=>{
  const m=await initMission(dir,{schemaVersion:1,reference:target});
  assert.equal((await recordMission(dir,{target})).pass,true);
  const previous=await readFile(join(dir,"state.json"),"utf8");await writeFile(join(dir,"loop.cancel"),"");
  const status=await missionStatus(dir);assert.equal(status.pass,false);assert.equal(status.decision,"stop");assert.match(status.reason,/cancelled/);
  assert.equal((await nextIteration(dir)).decision,"stop_incomplete");assert.equal((await missionCaptureContext(dir)).status.pass,false);
  const r=await recordMission(dir,{target},{expectedPolicyHash:m.policyHash,expectedAttempt:1});assert.equal(r.recorded,false);assert.equal(r.pass,false);assert.equal(await readFile(join(dir,"state.json"),"utf8"),previous);
}));
test("runtime cancellation prevents invoking even an approved capture",{skip:!["linux","darwin"].includes(process.platform)},()=>fixture(async(root,dir)=>{
  const executable=join(root,"fixture.sh"),marker=join(root,"executed");
  await writeFile(executable,'#!/bin/sh\nprintf "ok\\n"\n',{mode:0o700});
  const spec={schemaVersion:1,approved:true,executable,executableSha256:createHash("sha256").update(await readFile(executable)).digest("hex"),cases:[{id:"one",args:[]}]};
  const draft=await captureGoal(spec),m=await initMission(dir,draft.policy);await writeFile(join(dir,"loop.cancel"),"");
  await writeFile(executable,'#!/bin/sh\nprintf "ok\\n"; touch "'+marker+'"\n');
  spec.executableSha256=createHash("sha256").update(await readFile(executable)).digest("hex");
  await assert.rejects(captureMissionStep(dir,spec,{expectedPolicyHash:m.policyHash,expectedAttempt:0}),/cancelled/);
  await assert.rejects(readFile(marker),{code:"ENOENT"});assert.equal((await missionStatus(dir)).attempt,0);
}));
