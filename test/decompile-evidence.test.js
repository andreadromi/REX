import test from "node:test";
import assert from "node:assert/strict";
import {decompileEvidence} from "../src/decompile-evidence.js";

const sha="a".repeat(64);
const architecture={schemaVersion:1,producer:"Ghidra RexExport",program:{name:"fixture",language:"x86",format:"ELF",sha256:sha},truncated:false,functions:[{id:"a",name:"main",external:false},{id:"b",name:"helper",external:false},{id:"c",name:"ext",external:true}],calls:[]};
const report={schemaVersion:1,producer:"Ghidra RexDecompile",artifactSha256:sha,functions:[{id:"a",status:"observed",code:"int main(void) { return 0; }"},{id:"b",status:"observed",code:"void helper(void) {}"}]};
const options={expectedSha256:sha,requested:["a","b"]};

test("all observed produces complete evidence",()=>{
  const r=decompileEvidence(report,architecture,options);
  assert.equal(r.document.schemaVersion,1);
  assert.equal(r.document.artifactSha256,sha);
  assert.equal(r.document.required.length,2);
  assert.equal(r.document.observations.length,2);
  assert.ok(r.document.observations.every(o=>o.status==="observed"));
  assert.ok(r.fusion.allRequiredReported);
  assert.ok(r.scope.includes("pseudocode"));
});

test("observed evidence has codeSha256 and length",()=>{
  const r=decompileEvidence(report,architecture,options);
  for(const obs of r.document.observations){
    assert.match(obs.value.codeSha256,/^[a-f0-9]{64}$/);
    assert.ok(obs.value.length>0);
  }
});

test("unknown function produces unresolved evidence",()=>{
  const partial={...report,functions:[{id:"a",status:"observed",code:"int main(void) { return 0; }"}]};
  const r=decompileEvidence(partial,architecture,options);
  assert.equal(r.document.observations.filter(o=>o.status==="observed").length,1);
  assert.equal(r.document.observations.filter(o=>o.status==="unknown").length,1);
  assert.equal(r.fusion.allRequiredReported,false);
});

test("claims use pseudocode prefix with sha256 of function id",()=>{
  const r=decompileEvidence(report,architecture,options);
  for(const obs of r.document.observations){
    assert.ok(obs.claim.startsWith("pseudocode:"));
    assert.match(obs.claim,/^pseudocode:[a-f0-9]{64}$/);
  }
});

test("digest mismatch propagates error",()=>{
  assert.throws(()=>decompileEvidence(report,architecture,{expectedSha256:"b".repeat(64),requested:["a"]}),/SHA-256/);
});

test("external function requested propagates error",()=>{
  assert.throws(()=>decompileEvidence(report,architecture,{expectedSha256:sha,requested:["c"]}),/external/i);
});
