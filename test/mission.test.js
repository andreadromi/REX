import test from "node:test";
import assert from "node:assert/strict";
import {missionPlan} from "../src/mission.js";
import {initMission,recordMission,missionStatus,missionCancelled,missionCaptureContext} from "../src/mission-session.js";
import {mkdtemp,rm,writeFile,chmod,readFile,open} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";

const target=v=>({schemaVersion:1,scenarios:[{id:"cli",required:["io"],observations:{io:{schemaVersion:1,cases:[{id:"one",input:"x",status:"observed",output:v}]}}}]});
const sha="a".repeat(64);
const base={schemaVersion:1,reference:target(1)};
const full={...base,evidence:{artifactSha256:sha,required:["format"]},exploration:{start:"home",states:[{id:"home",actions:[{id:"open",approved:true}]}]}};
const obs={id:"1",claim:"format",provider:"fixture",source:"r",artifactSha256:sha,status:"observed",value:"ELF"};
const good={target:target(1),evidence:[obs],transitions:[{from:"home",action:"open",status:"observed",to:"home"}]};
test("contract-only mission passes matching observations",()=>assert.equal(missionPlan(base,{target:target(1)}).pass,true));
test("matching output alone cannot complete required evidence and exploration",()=>{const r=missionPlan(full,{target:target(1)});assert.equal(r.pass,false);assert.equal(r.decision,"collect_evidence");});
test("complete only when all approved requirements pass",()=>assert.equal(missionPlan(full,good).pass,true));
test("missing evidence and conflicting evidence fail",()=>{assert.equal(missionPlan(full,{...good,evidence:[]}).pass,false);assert.equal(missionPlan(full,{...good,evidence:[obs,{...obs,id:"2",value:"PE"}]}).pass,false);});
test("regression triggers correction",()=>assert.equal(missionPlan(full,{...good,target:target(0)},good).decision,"repair_regression"));
test("unapproved action not inserted into fixed exploration scope",()=>assert.throws(()=>missionPlan(full,{...good,transitions:[{from:"home",action:"other",status:"observed",to:"home"}]})));
test("unapproved extra evidence rejected",()=>assert.throws(()=>missionPlan(base,{target:target(1),evidence:[]})));
async function withDir(fn){const root=await mkdtemp(join(tmpdir(),"rex-mission-"));try{await fn(join(root,"mission"));}finally{await rm(root,{recursive:true,force:true});}}
test("persistent mission resumes and detects regression",()=>withDir(async dir=>{
  await initMission(dir,base);
  assert.equal((await missionStatus(dir)).attempt,0);
  assert.equal((await recordMission(dir,{target:target(0)})).pass,false);
  assert.equal((await recordMission(dir,{target:target(1)})).pass,true);
  assert.equal((await missionStatus(dir)).decision,"complete_within_scope");
  assert.equal((await recordMission(dir,{target:target(0)})).decision,"repair_regression");
}));
test("explicit identical attempts stop within budget",()=>withDir(async dir=>{
  await initMission(dir,base,{maxAttempts:5,stallLimit:2});
  for(let i=0;i<2;i++)assert.equal((await recordMission(dir,{target:target(0)})).decision,"correct");
  const stop=await recordMission(dir,{target:target(0)});
  assert.equal(stop.decision,"stop");assert.equal(stop.attempt,3);
  assert.equal((await recordMission(dir,{target:target(1)})).recorded,false);
}));
test("budget exhausted before unverified completion",()=>withDir(async dir=>{
  await initMission(dir,base,{maxAttempts:1});
  assert.equal((await recordMission(dir,{target:target(0)})).decision,"stop");
}));
test("policy edits and invalid history rejected",()=>withDir(async dir=>{
  await initMission(dir,base);const p=join(dir,"policy.json");
  await chmod(p,0o600);await writeFile(p,JSON.stringify({...base,reference:target(2)}));
  await assert.rejects(missionStatus(dir),/integrity/);
}));
test("concurrent evaluation lock prevents another writer",()=>withDir(async dir=>{
  await initMission(dir,base);const f=await open(join(dir,".mission.lock"),"wx");
  try{await assert.rejects(recordMission(dir,{target:target(1)}),/locked/);}finally{await f.close();}
}));
test("tampered last input rejected",()=>withDir(async dir=>{
  await initMission(dir,base);await recordMission(dir,{target:target(0)});
  const path=join(dir,"state.json"),s=JSON.parse(await readFile(path,"utf8"));
  s.last.input.target=target(1);await writeFile(path,JSON.stringify(s));
  await assert.rejects(missionStatus(dir),/integrity/);
}));
test("previous captured target cannot be changed silently",()=>withDir(async dir=>{
  await initMission(dir,base);await recordMission(dir,{target:target(0)});await recordMission(dir,{target:target(1)});
  const path=join(dir,"state.json"),state=JSON.parse(await readFile(path,"utf8"));
  state.last.previous.target=target(2);await writeFile(path,JSON.stringify(state));
  await assert.rejects(missionStatus(dir),/Previous target integrity/);
}));
test("reordering object keys does not avoid the stall limit",()=>withDir(async dir=>{
  await initMission(dir,full,{stallLimit:1});
  const first={...good,target:target(0)};await recordMission(dir,first);
  const reordered={transitions:first.transitions,evidence:first.evidence,target:first.target};
  assert.equal((await recordMission(dir,reordered)).decision,"stop");
}));
test("initial status provides concrete next observations",()=>withDir(async dir=>{
  await initMission(dir,full);const r=await missionStatus(dir);
  assert.equal(r.pass,false);assert.ok(r.tasks.some(t=>t.category==="contract"));assert.ok(r.tasks.some(t=>t.category==="evidence"));assert.ok(r.tasks.some(t=>t.category==="exploration"));
}));
test("irrelevant observation fields rejected",()=>assert.throws(()=>missionPlan(base,{target:target(1),nonce:123}),/Unknown mission/));
test("missionCancelled returns false when no cancel file exists",()=>withDir(async dir=>{
  await initMission(dir,base);
  assert.equal(await missionCancelled(dir),false);
}));
test("missionCancelled returns true when loop.cancel exists",()=>withDir(async dir=>{
  await initMission(dir,base);
  await writeFile(join(dir,"loop.cancel"),"");
  assert.equal(await missionCancelled(dir),true);
}));
test("missionCaptureContext returns policy, status and maxAttempts",()=>withDir(async dir=>{
  await initMission(dir,base,{maxAttempts:8});
  const ctx=await missionCaptureContext(dir);
  assert.deepEqual(ctx.policy,base);
  assert.equal(ctx.maxAttempts,8);
  assert.equal(ctx.status.attempt,0);
  assert.equal(ctx.status.pass,false);
}));
test("recordMission on cancelled mission returns recorded false with stop decision",()=>withDir(async dir=>{
  await initMission(dir,base);
  await writeFile(join(dir,"loop.cancel"),"");
  const r=await recordMission(dir,{target:target(1)});
  assert.equal(r.recorded,false);
  assert.equal(r.decision,"stop");
}));
test("expectedAttempt mismatch throws",()=>withDir(async dir=>{
  await initMission(dir,base);
  await recordMission(dir,{target:target(0)});
  await assert.rejects(recordMission(dir,{target:target(1)},{expectedAttempt:0}),/attempt changed/i);
}));
test("expectedPolicyHash mismatch on missionStatus throws",()=>withDir(async dir=>{
  await initMission(dir,base);
  await assert.rejects(missionStatus(dir,{expectedPolicyHash:"b".repeat(64)}),/policy hash mismatch/i);
}));
