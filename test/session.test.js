import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,chmod,rm,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {initialize,evaluate,loadSession} from "../src/session.js";
const reference=JSON.parse(await readFile(new URL("../examples/reference.json",import.meta.url),"utf8"));
const target=JSON.parse(await readFile(new URL("../examples/target.json",import.meta.url),"utf8"));
async function withSession(fn,options={}){
  const root=await mkdtemp(join(tmpdir(),"rex-"));
  try{const dir=join(root,"session");await initialize(dir,reference,options);await fn(dir);}
  finally{await rm(root,{recursive:true,force:true});}
}
test("baseline integrity, inspection and completion",()=>withSession(async dir=>{
  const a=await evaluate(dir,target);
  assert.equal(a.pass,false);
  assert.equal((await evaluate(dir,target,{recordAttempt:false})).iteration,1);
  assert.equal((await evaluate(dir,reference)).decision.action,"complete");
  const p=join(dir,"reference.json");await chmod(p,0o600);await writeFile(p,"{}");
  await assert.rejects(loadSession(dir),/integrity/);
}));
test("identical failed attempts trigger stall limit",()=>withSession(async dir=>{
  for(let i=0;i<3;i++)assert.equal((await evaluate(dir,target)).decision.action,"correct");
  const last=await evaluate(dir,target);assert.equal(last.decision.action,"stop");assert.equal(last.iteration,4);
  assert.equal((await evaluate(dir,reference)).decision.action,"stop");
  assert.equal(JSON.parse(await readFile(join(dir,"history.json"),"utf8")).length,4);
},{maxIterations:12,stallLimit:3}));
test("unrecorded evidence cannot complete an inspection",()=>withSession(async dir=>{
  const a=await evaluate(dir,reference,{recordAttempt:false});assert.equal(a.decision.action,"collect_evidence");assert.equal(a.recorded,false);assert.equal(a.iteration,0);
  await assert.rejects(stat(join(dir,"history.json")),{code:"ENOENT"});
  assert.equal((await evaluate(dir,reference)).decision.action,"complete");
  assert.equal((await evaluate(dir,reference,{recordAttempt:false})).decision.action,"complete");
}));
test("iteration budget cannot be exceeded",()=>withSession(async dir=>{
  assert.equal((await evaluate(dir,target)).decision.action,"stop");
  const a=await evaluate(dir,reference);assert.equal(a.decision.action,"stop");assert.equal(a.iteration,1);
},{maxIterations:1}));
test("completed final attempt remains readable",()=>withSession(async dir=>{
  assert.equal((await evaluate(dir,reference)).decision.action,"complete");
  const a=await evaluate(dir,reference,{recordAttempt:false});assert.equal(a.decision.action,"complete");assert.equal(a.iteration,1);
},{maxIterations:1}));
test("existing lock prevents concurrent evaluation",()=>withSession(async dir=>{
  const p=join(dir,".session.lock");await writeFile(p,"");
  await assert.rejects(evaluate(dir,target),/locked/);await rm(p);
  assert.equal((await evaluate(dir,target)).iteration,1);
}));
test("corrupt history fails closed and releases lock",()=>withSession(async dir=>{
  const p=join(dir,"history.json");await writeFile(p,"{}");
  await assert.rejects(evaluate(dir,target),/history/);await assert.rejects(stat(join(dir,".session.lock")),{code:"ENOENT"});
}));
test("invalid stored iteration limits rejected",()=>withSession(async dir=>{
  const p=join(dir,"manifest.json"),m=JSON.parse(await readFile(p,"utf8"));m.maxIterations=0;await chmod(p,0o600);await writeFile(p,JSON.stringify(m));
  await assert.rejects(loadSession(dir),/iteration limits/);
}));
