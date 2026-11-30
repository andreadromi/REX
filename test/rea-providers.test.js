import test from "node:test";
import assert from "node:assert/strict";
import {providers} from "../src/providers.js";

test("REA binary provider listed for native ELF with rea available",()=>{
  const r=providers({kind:"binary",format:"elf"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-binary");
  assert.ok(rea,"rea-binary provider should be listed");
  assert.equal(rea.availability,"reported_present");
});

test("REA binary provider unverified when rea not in available",()=>{
  const r=providers({kind:"binary",format:"elf"},[]);
  const rea=r.providers.find(p=>p.id==="rea-binary");
  assert.ok(rea);
  assert.equal(rea.availability,"unverified");
});

test("REA android provider listed for APK",()=>{
  const r=providers({format:"apk",platform:"android"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-android");
  assert.ok(rea,"rea-android provider should be listed");
  assert.equal(rea.availability,"reported_present");
});

test("REA web provider listed for web targets",()=>{
  const r=providers({kind:"web"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-web");
  assert.ok(rea,"rea-web provider should be listed");
});

test("REA managed provider listed for dotnet",()=>{
  const r=providers({format:"dotnet"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-managed");
  assert.ok(rea,"rea-managed provider should be listed");
});

test("REA macos-ui provider listed for desktop macos",()=>{
  const r=providers({kind:"desktop",platform:"macos"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-macos-ui");
  assert.ok(rea);
});

test("REA windows-ui provider listed for desktop windows",()=>{
  const r=providers({kind:"desktop",platform:"windows"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-windows-ui");
  assert.ok(rea);
});

test("REA build provider listed for native targets",()=>{
  const r=providers({kind:"binary",format:"elf"},["rea"]);
  const rea=r.providers.find(p=>p.id==="rea-build");
  assert.ok(rea);
});

test("passthrough invokeTool skips validation for bridged tools",async()=>{
  const {invokeTool}=await import("../src/mcp-arguments.js");
  const defs=[["test_pass","desc",{type:"object",properties:{},required:[],additionalProperties:false},async(a)=>({got:a}),{passthrough:true}]];
  const r=await invokeTool(defs,{name:"test_pass",arguments:{arbitraryKey:"value",nested:{deep:true}}});
  assert.equal(r.isError,undefined);
  const parsed=JSON.parse(r.content[0].text);
  assert.equal(parsed.got.arbitraryKey,"value");
  assert.equal(parsed.got.nested.deep,true);
});

test("non-passthrough invokeTool still validates",async()=>{
  const {invokeTool}=await import("../src/mcp-arguments.js");
  const defs=[["test_strict","desc",{type:"object",properties:{name:{type:"string"}},required:["name"],additionalProperties:false},async(a)=>a]];
  const r=await invokeTool(defs,{name:"test_strict",arguments:{name:"ok",extra:1}});
  assert.equal(r.isError,true);
  assert.ok(r.content[0].text.includes("Unexpected"));
});
