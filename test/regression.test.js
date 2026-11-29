import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {motion,evidence} from "../src/intelligence.js";
import {initialize,evaluate} from "../src/session.js";
const reference=JSON.parse(await readFile(new URL("../examples/reference.json",import.meta.url),"utf8"));
const target=JSON.parse(await readFile(new URL("../examples/target.json",import.meta.url),"utf8"));
test("unchanged explicit attempts reach the stall limit",async()=>{
  const root=await mkdtemp(join(tmpdir(),"rex-regression-"));
  try{
    const dir=join(root,"session");await initialize(dir,reference,{maxIterations:10,stallLimit:2});
    assert.equal((await evaluate(dir,target,{recordAttempt:true})).decision.action,"correct");
    assert.equal((await evaluate(dir,target,{recordAttempt:true})).iteration,2);
    const r=await evaluate(dir,target,{recordAttempt:true});
    assert.equal(r.iteration,3);assert.equal(r.decision.action,"stop");
  }finally{await rm(root,{recursive:true,force:true});}
});
test("passive checks do not consume correction budget",async()=>{
  const root=await mkdtemp(join(tmpdir(),"rex-regression-"));
  try{const dir=join(root,"session");await initialize(dir,reference);await evaluate(dir,target);assert.equal((await evaluate(dir,target,{recordAttempt:false})).iteration,1);}
  finally{await rm(root,{recursive:true,force:true});}
});
test("inconsistent history cannot report completion",async()=>{
  const root=await mkdtemp(join(tmpdir(),"rex-regression-"));
  try{
    const dir=join(root,"session");await initialize(dir,reference);await evaluate(dir,target);
    const file=join(dir,"history.json"),history=JSON.parse(await readFile(file,"utf8"));
    history[0].pass=true;history[0].remaining=0;await writeFile(file,JSON.stringify(history));
    await assert.rejects(evaluate(dir,target),/Recorded evidence does not match/);
  }finally{await rm(root,{recursive:true,force:true});}
});
test("deep evidence chain is processed without recursive stack overflow",()=>{
  const records=Array.from({length:15000},(_,i)=>({id:String(i),claim:"observation",status:"unknown",sources:[],dependsOn:i===14999?[]:[String(i+1)]}));
  assert.equal(evidence(records).records.length,15000);
  records[14999].dependsOn=["0"];assert.throws(()=>evidence(records),/Cyclic evidence/);
});
test("identical extreme motion remains finite and passes",()=>{
  const trace=[{t:0,value:-1e308},{t:50,value:0},{t:100,value:1e308}];
  const r=motion(trace,trace);assert.equal(r.pass,true);assert.equal(r.rmsValueDifference,0);
});
test("motion differences beyond numeric range are rejected",()=>{
  const a=[{t:0,value:-1e308},{t:100,value:-1e308}],b=[{t:0,value:1e308},{t:100,value:1e308}];
  assert.throws(()=>motion(a,b),/numeric range/);
});
test("large representable motion RMS stays finite",()=>{
  const a=[{t:0,value:0},{t:100,value:0}],b=[{t:0,value:1e200},{t:100,value:1e200}];
  assert.equal(motion(a,b).rmsValueDifference,1e200);
});
