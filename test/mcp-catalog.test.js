import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {toolDefinitions} from "../src/mcp-catalog.js";
import {invokeTool} from "../src/mcp-arguments.js";
import {initMission} from "../src/mission-session.js";
import {reportServer} from "../src/report-server.js";
import {once} from "node:events";
const sha="a".repeat(64),code="class A {}";
const io={schemaVersion:1,cases:[{id:"one",input:1,status:"observed",output:2}]};
const contract={schemaVersion:1,scenarios:[{id:"cli",required:["io"],observations:{io}}]};
const snapshot={schemaVersion:1,unit:"css-px",states:[{id:"home",viewport:{width:100,height:100},elements:[{id:"a",role:"button",bounds:{x:0,y:0,width:10,height:10},style:{color:"red"}}]}]};
const graph={schemaVersion:1,producer:"Ghidra RexExport",program:{name:"fixture",language:"x86",format:"ELF",sha256:sha},truncated:false,functions:[{id:"a",name:"main",external:false}],calls:[]};
const motion=[{t:0,value:0},{t:100,value:1}],behavior=[{id:"open",from:"home",action:"click",to:"open",status:"observed"}];
const profile={schemaVersion:1,method:"seek-computed",durationMs:100,frames:[0,50,100].map(t=>({t,values:{x:t/10,y:0,width:10,height:10,opacity:1}}))};
const pair=v=>({reference:v,target:v});
const cases={
 rex_managed_evidence:{report:{schemaVersion:1,provider:"jadx",artifactSha256:sha,complete:false,files:[{path:"A.java",sha256:createHash("sha256").update(code).digest("hex"),sizeBytes:Buffer.byteLength(code),code}]},expectedSha256:sha,requiredPaths:["A.java"]},
 rex_decompiled_functions:{report:{schemaVersion:1,producer:"Ghidra RexDecompile",artifactSha256:sha,functions:[{id:"a",status:"observed",code:"int main(void){return 0;}"}]},architecture:graph,expectedSha256:sha,requested:["a"]},
 rex_elf_dependency_graph:{reports:[{id:"app",artifactSha256:sha,provider:"rex-elf-dependencies",format:"ELF",bits:64,byteOrder:"little",dynamicTable:"present",soname:null,needed:[]}],root:"app"},
 rex_architecture_map:{report:graph,expectedSha256:sha,focus:"a"},rex_motion_profile:pair(profile),
 rex_propose_exploration:{elements:[{tag:"button",role:"button",visible:true,enabled:true,identities:{id:"toggle"}}]},
 rex_compile_goal:{inventory:{schemaVersion:1,descriptor:{kind:"cli"},scenarios:[{id:"cli",kind:"io",observations:{io}}]}},
 rex_runtime_contract:{capture:{schemaVersion:1,provenance:{executableSha256:sha,platform:"linux",arch:"x64",environment:"minimal C locale, UTC, new working directory per case"},cases:[{id:"one",input:{args:[]},status:"observed",output:{exitCode:0,stdoutBase64:"",stderrBase64:""}}]}},
 rex_mission_plan:{policy:{schemaVersion:1,reference:contract},input:{target:contract}},
 rex_fuse:{document:{schemaVersion:1,artifactSha256:sha,required:["a"],observations:[{id:"a",claim:"a",source:"fixture",provider:"fixture",artifactSha256:sha,status:"observed",value:1}]}},
 rex_design_profile:{snapshot},rex_design_diff:pair(snapshot),rex_correction:{...pair(contract),previous:null},
 rex_explore:{model:{schemaVersion:1,start:"home",states:[{id:"home",actions:[{id:"open",approved:true}]}],transitions:[]}},
 rex_ghidra:{report:graph,expectedSha256:sha},rex_providers:{descriptor:{kind:"cli"}},rex_io:pair(io),rex_drift:{...pair(snapshot),previous:snapshot},rex_compare:pair(snapshot),rex_direct:pair(snapshot),rex_motion:pair(motion),rex_behavior:pair(behavior),rex_evidence:{records:[{id:"a",claim:"a",status:"observed",sources:["fixture"]}]},rex_decide:{history:[{remaining:0,evidenceComplete:true,pass:true}]},rex_contract:pair(contract),rex_audit:{required:["snapshot"],reports:{snapshot:{pass:true}}}
};
test("all actual default MCP tools accept valid fixtures and reject extra arguments",async()=>{
 const defs=await toolDefinitions({});assert.deepEqual(defs.map(d=>d[0]).sort(),Object.keys(cases).sort());
 for(const [name,args] of Object.entries(cases)){
  const r=await invokeTool(defs,{name,arguments:args});assert.notEqual(r.isError,true,name+": "+r.content[0].text);assert.ok(JSON.parse(r.content[0].text),name);
  assert.equal((await invokeTool(defs,{name,arguments:{...args,unexpected:true}})).isError,true,name);
  assert.equal((await invokeTool(defs,{name,arguments:{}})).isError,true,name);
 }
 for(const name of ["rex_motion_profile","rex_io","rex_behavior","rex_contract"])assert.equal((await invokeTool(defs,{name,arguments:{...cases[name],options:{}}})).isError,true,name);
 assert.equal(JSON.parse((await invokeTool(defs,{name:"rex_io",arguments:pair(io)})).content[0].text).pass,true);
 const changed=structuredClone(io);changed.cases[0].output=3;
 assert.equal(JSON.parse((await invokeTool(defs,{name:"rex_io",arguments:{reference:io,target:changed}})).content[0].text).pass,false);
});
test("actual catalog exposes persistent writes only with explicit operator mode",async()=>{
 const root=await mkdtemp(join(tmpdir(),"rex-catalog-"));try{
  const dir=join(root,"mission"),m=await initMission(dir,{schemaVersion:1,reference:contract});
  const env={REX_MISSION_DIR:dir,REX_MISSION_POLICY_HASH:m.policyHash};
  const read=await toolDefinitions(env);assert.equal(read.length,28);assert.equal((await invokeTool(read,{name:"rex_mission_record",arguments:{input:{target:contract},expectedAttempt:0}})).isError,true);
  const write=await toolDefinitions({...env,REX_MISSION_MODE:"write"});assert.equal(write.length,29);
  const args={input:{target:contract},expectedAttempt:0};
  assert.equal(JSON.parse((await invokeTool(write,{name:"rex_mission_record",arguments:args})).content[0].text).pass,true);
  assert.equal((await invokeTool(write,{name:"rex_mission_record",arguments:args})).isError,true);
  assert.equal(JSON.parse((await invokeTool(write,{name:"rex_next_iteration"})).content[0].text).decision,"complete");
 }finally{await rm(root,{recursive:true,force:true});}
});
test("remote MCP definitions require startup configuration and call real authenticated server",async()=>{
 const root=await mkdtemp(join(tmpdir(),"rex-catalog-remote-")),key="fixture-only-key-123456789",server=reportServer({directory:root,nativeDirectory:root,key});
 try{
  const bytes=Buffer.alloc(64);bytes.set([127,69,76,70,2,1,1]);bytes.writeUInt16LE(62,18);bytes.writeUInt32LE(1,20);bytes.writeUInt16LE(64,52);
  const id=createHash("sha256").update(bytes).digest("hex");await writeFile(join(root,id),bytes);await writeFile(join(root,sha+".json"),JSON.stringify(graph));
  server.listen(0,"127.0.0.1");await once(server,"listening");
  const path=join(root,"config.json");await writeFile(path,JSON.stringify({baseUrl:"http://127.0.0.1:"+server.address().port,keyEnv:"REX_FIXTURE_KEY",allowLoopbackHttp:true}));
  await assert.rejects(toolDefinitions({REX_REMOTE_CONFIG:path}),/key/);
  const defs=await toolDefinitions({REX_REMOTE_CONFIG:path,REX_FIXTURE_KEY:key});assert.equal(defs.length,28);
  const call=(name,args)=>invokeTool(defs,{name,arguments:args});
  assert.equal(JSON.parse((await call("rex_remote_native",{sha256:id})).content[0].text).report.artifactSha256,id);
  assert.equal(JSON.parse((await call("rex_remote_ghidra",{sha256:sha,focus:"a"})).content[0].text).focus.id,"a");
  assert.equal((await call("rex_remote_native",{sha256:"0".repeat(64)})).isError,true);
  assert.equal((await call("rex_remote_ghidra",{sha256:sha,limit:101})).isError,true);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(root,{recursive:true,force:true});}
});
