import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {identifyBytes} from "../src/signatures.js";
import {inspectArtifact} from "../src/artifact.js";
test("ELF magic",()=>assert.ok((()=>identifyBytes(new Uint8Array([127,69,76,70])).format==="ELF")()));
test("MZ not assumed to be PE",()=>assert.ok((()=>identifyBytes(new Uint8Array([77,90])).format==="MZ")()));
test("ambiguous Java and Mach-O",()=>assert.ok((()=>identifyBytes(new Uint8Array([202,254,186,190])).confidence==="ambiguous")()));
test("ZIP not assumed to be APK",()=>assert.ok((()=>identifyBytes(new Uint8Array([80,75,3,4])).format==="ZIP")()));
test("DEX signature",()=>assert.ok((()=>identifyBytes(new Uint8Array([100,101,120,10])).format==="DEX")()));
test("truncated signature is unknown",()=>assert.ok((()=>identifyBytes(new Uint8Array([127,69,76])).format==="unknown")()));
test("artifact hashes exact bytes and enforces byte limit",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"rex-artifact-"));
 try{
  const p=join(dir,"fixture");await writeFile(p,"abc");
  const result=await inspectArtifact(p);
  assert.equal(result.sha256,"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(result.size,3);assert.equal(result.signature.format,"unknown");
  await assert.rejects(inspectArtifact(p,{maxBytes:2}),/byte limit/);
  await assert.rejects(inspectArtifact(dir),/regular artifact/);
 }finally{await rm(dir,{recursive:true,force:true});}
});
