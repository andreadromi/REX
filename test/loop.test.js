import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {nextIteration} from "../src/loop.js";
import {initMission,recordMission} from "../src/mission-session.js";

const target=v=>({schemaVersion:1,scenarios:[{id:"cli",required:["io"],observations:{io:{schemaVersion:1,cases:[{id:"one",input:"x",status:"observed",output:v}]}}}]});
const base={schemaVersion:1,reference:target(1)};
async function withDir(fn){const root=await mkdtemp(join(tmpdir(),"rex-loop-"));try{await fn(join(root,"mission"));}finally{await rm(root,{recursive:true,force:true});}}

test("fresh mission returns continue",()=>withDir(async dir=>{
  await initMission(dir,base);
  const r=await nextIteration(dir);
  assert.equal(r.decision,"continue");
  assert.equal(r.pass,false);
  assert.equal(r.attempt,0);
  assert.ok(r.prompt.includes("Continue the approved REX mission"));
}));

test("passing mission returns complete",()=>withDir(async dir=>{
  await initMission(dir,base);
  await recordMission(dir,{target:target(1)});
  const r=await nextIteration(dir);
  assert.equal(r.decision,"complete");
  assert.equal(r.pass,true);
  assert.ok(r.attempt>0);
  assert.ok(r.prompt.includes("measured scope passes"));
}));

test("stopped mission returns stop_incomplete",()=>withDir(async dir=>{
  await initMission(dir,base,{stallLimit:1});
  await recordMission(dir,{target:target(0)});
  await recordMission(dir,{target:target(0)});
  const r=await nextIteration(dir);
  assert.equal(r.decision,"stop_incomplete");
  assert.equal(r.pass,false);
  assert.ok(r.prompt.includes("stop condition"));
}));

test("continue prompt includes attempt and remaining",()=>withDir(async dir=>{
  await initMission(dir,base);
  await recordMission(dir,{target:target(0)});
  const r=await nextIteration(dir);
  assert.equal(r.decision,"continue");
  assert.ok(r.prompt.includes("Attempt: 1"));
  assert.ok(r.prompt.includes("Remaining:"));
}));

test("task sanitization: unknown category and invalid modality",()=>withDir(async dir=>{
  await initMission(dir,base);
  const r=await nextIteration(dir);
  for(const t of r.tasks){
    assert.ok(["contract","evidence","exploration","unknown"].includes(t.category));
    assert.ok(t.modality===null||["snapshot","pixels","motion","behavior","io"].includes(t.modality));
    assert.ok(Number.isInteger(t.priority));
  }
}));

test("policyHash is returned",()=>withDir(async dir=>{
  await initMission(dir,base);
  const r=await nextIteration(dir);
  assert.match(r.policyHash,/^[a-f0-9]{64}$/);
}));

test("scope field present",()=>withDir(async dir=>{
  await initMission(dir,base);
  const r=await nextIteration(dir);
  assert.ok(r.scope.includes("persisted measurements"));
}));
