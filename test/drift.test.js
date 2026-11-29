import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {drift} from "../src/drift.js";
const reference=JSON.parse(await readFile(new URL("../examples/reference.json",import.meta.url),"utf8"));
const change=(x)=>{const t=structuredClone(reference);x(t.states[0],t.states[0].elements[0]);return t;};
test("recognizes a verified correction",()=>{
  const r=drift(reference,change((s,e)=>e.bounds.x+=10),reference);
  assert.equal(r.counts.fixed,1);assert.equal(r.decision,"complete");
});
test("detects regressions even if total discrepancy count stays unchanged",()=>{
  const r=drift(reference,change((s,e)=>e.bounds.x+=10),change((s,e)=>e.bounds.y+=10));
  assert.equal(r.beforeRemaining,r.afterRemaining);assert.equal(r.counts.fixed,1);assert.equal(r.counts.regressions,1);assert.equal(r.decision,"repair_regression");
});
test("disappearing element cannot hide an unresolved design difference",()=>{
  const r=drift(reference,change((s,e)=>e.bounds.x+=10),change((s,e)=>e.id="different"));
  assert.equal(r.counts.fixed,0);assert.equal(r.counts.obscured,1);assert.equal(r.decision,"repair_regression");
});
test("newly observable geometry is not called a regression",()=>{
  const r=drift(reference,change((s,e)=>e.id="different"),change((s,e)=>e.bounds.x+=10));
  assert.equal(r.counts.newlyObserved,1);assert.equal(r.counts.regressions,0);
});
test("tracks partial improvement and worsening in physical units",()=>{
  const a=change((s,e)=>{e.bounds.x+=10;e.bounds.y+=5;});
  const b=change((s,e)=>{e.bounds.x+=2;e.bounds.y+=20;});
  const r=drift(reference,a,b);assert.equal(r.counts.improved,1);assert.equal(r.counts.worsened,1);assert.equal(r.decision,"repair_regression");
});
test("unchanged differences are persistent",()=>{
  const a=change((s,e)=>e.bounds.x+=10);const r=drift(reference,a,a);assert.equal(r.counts.persistent,1);assert.equal(r.decision,"continue");
});
test("missing state cannot falsely resolve a known geometry difference",()=>{
  const r=drift(reference,change((s,e)=>e.bounds.x+=10),change(s=>s.id="other"));assert.equal(r.counts.obscured,1);assert.equal(r.counts.fixed,0);
});
