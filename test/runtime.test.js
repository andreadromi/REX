import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {captureRuntime} from "../src/runtime.js";
import {ioParity} from "../src/io-parity.js";
const sha=createHash("sha256").update(await readFile(process.execPath)).digest("hex");
const spec={schemaVersion:1,approved:true,executable:process.execPath,executableSha256:sha,cases:[{id:"success",args:["-e","process.stdout.write(Buffer.from([0,255,10]));process.stderr.write('note')"]},{id:"failure",args:["-e","process.exit(7)"]}]};
test("real trusted runtime captures exact bytes and nonzero exit status",async()=>{
 const r=await captureRuntime(spec);assert.equal(r.cases[0].status,"observed");assert.equal(r.cases[0].output.stdoutBase64,"AP8K");assert.equal(r.cases[0].output.stderrBase64,"bm90ZQ==");assert.equal(r.cases[1].output.exitCode,7);assert.equal(r.provenance.executableSha256,sha);
 assert.equal(ioParity(r,await captureRuntime(spec)).pass,true);
});
test("approval and digest required before executing",async()=>{
 await assert.rejects(captureRuntime({...spec,approved:false}),/approved/);await assert.rejects(captureRuntime({...spec,executableSha256:"0".repeat(64)}),/mismatch/);
});
test("timeout becomes unknown and never certifies parity",async()=>{
 const r=await captureRuntime({...spec,timeoutMs:100,cases:[{id:"sleep",args:["-e","setTimeout(()=>{},10000)"]}]});assert.equal(r.cases[0].status,"unknown");assert.equal(ioParity(r,r).pass,false);
});
test("output cap becomes unknown",async()=>{
 const r=await captureRuntime({...spec,maxOutputBytes:16,cases:[{id:"large",args:["-e","process.stdout.write('x'.repeat(10000))"]}]});assert.equal(r.cases[0].status,"unknown");assert.equal(r.cases[0].reason,"output_limit");
});
test("no inherited secret environment variables",async()=>{
 process.env.REX_RUNTIME_TEST_SECRET="test-only";
 try{const r=await captureRuntime({...spec,cases:[{id:"env",args:["-e","process.stdout.write(String(process.env.REX_RUNTIME_TEST_SECRET))"]}]});assert.equal(Buffer.from(r.cases[0].output.stdoutBase64,"base64").toString(),"undefined");}finally{delete process.env.REX_RUNTIME_TEST_SECRET;}
});
test("invalid cases rejected before executing",async()=>{
 await assert.rejects(captureRuntime({...spec,cases:[spec.cases[0],spec.cases[0]]}),/duplicate/);await assert.rejects(captureRuntime({...spec,timeoutMs:0}),/limits/);
});
