import test from "node:test";
import assert from "node:assert/strict";
import {createReaBridge} from "../src/rea-bridge.js";
import {reaToolDefinitions} from "../src/rea-tools.js";
import {toolDefinitions} from "../src/mcp-catalog.js";
import {invokeTool} from "../src/mcp-arguments.js";
import {fuseEvidence} from "../src/fusion.js";
const env={REX_REA_COMMAND:"node",REX_REA_ARGS:'["/tmp/provider path.js"]'},sha="a".repeat(64);
const fixtureTool=name=>({name,description:"fixture analysis",inputSchema:{type:"object",properties:{},additionalProperties:true}});
function fixture(){
 let attempts=0,closed=0,fail=true;
 const bridge=createReaBridge(()=>({
  async connect(){attempts++;if(fail){fail=false;throw Error("fixture unavailable");}},
  async listTools(p){return p.cursor?{tools:[fixtureTool("second")]}:{tools:[fixtureTool("first")],nextCursor:"next"};},
  async callTool({name}){return name==="second"?{isError:true,content:[{type:"text",text:"failed"}]}:{content:[{type:"image",data:"AA==",mimeType:"image/png"}],structuredContent:{answer:42}};},
  async close(){closed++;}
 }),()=>({}));
 return {bridge,counts:()=>({attempts,closed})};
}
test("failed connection is cleaned and retry discovers every page",async()=>{
 const {bridge,counts}=fixture();await assert.rejects(bridge.connect("node"),/unavailable/);
 assert.equal(bridge.connected(),false);assert.deepEqual(bridge.cachedTools(),[]);
 await bridge.connect("node");assert.equal(bridge.cachedTools().length,2);assert.equal(counts().attempts,2);
 await bridge.disconnect();assert.equal(bridge.connected(),false);assert.equal(counts().closed,2);
});
test("one catalog retains every default REX tool and adds only three analysis tools",async()=>{
 const core=await toolDefinitions({}),unified=await toolDefinitions(env);
 assert.equal(core.length,26);assert.equal(unified.length,29);
 assert.deepEqual(unified.slice(0,26).map(t=>t[0]),core.map(t=>t[0]));
 assert.equal(new Set(unified.map(t=>t[0])).size,29);
 assert.ok(!unified.some(t=>t[0].startsWith("rex_rea_")));
});
test("provider failure does not hide core; discovery retries, original result and errors survive, evidence stays unresolved",async()=>{
 const {bridge}=fixture();
 const defs=await reaToolDefinitions(env,bridge,["rex_fuse","rex_contract"]);
 const call=(name,args={})=>invokeTool(defs,{name,arguments:args});
 const first=JSON.parse((await call("rex_engine_status")).content[0].text);
 assert.equal(first.connected,false);assert.ok(first.coreTools.includes("rex_fuse"));
 const list=JSON.parse((await call("rex_analysis_discover",{limit:1})).content[0].text);
 assert.equal(list.total,2);assert.equal(list.nextOffset,1);assert.equal(list.tools[0].name,"first");
 const result=await call("rex_analysis_call",{tool:"first",arguments:{},artifactSha256:sha,claim:"test claim"});
 assert.equal(result.content[0].type,"image");assert.equal(result.structuredContent.answer,42);
 const meta=JSON.parse(result.content.at(-1).text);assert.equal(meta.observation.status,"inferred");
 const fused=fuseEvidence({schemaVersion:1,artifactSha256:sha,required:["test claim"],observations:[meta.observation]});
 assert.equal(fused.allRequiredReported,false);
 const bad=await call("rex_analysis_call",{tool:"second",arguments:{},artifactSha256:sha,claim:"test claim"});
 assert.equal(bad.isError,true);assert.equal(JSON.parse(bad.content.at(-1).text).observation.status,"unknown");
 await bridge.disconnect();
});
