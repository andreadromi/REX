import test from "node:test";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

test("real MCP stdio: one REX server discovers subordinate fixture and preserves core verification",async()=>{
 const rex=fileURLToPath(new URL("../src/mcp.js",import.meta.url));
 const rea=fileURLToPath(new URL("../fixtures/rea-mcp-fixture.mjs",import.meta.url));
 const client=new Client({name:"rex-unified-test",version:"1.0.0"},{capabilities:{}});
 const transport=new StdioClientTransport({command:process.execPath,args:[rex],env:{...process.env,REX_REA_COMMAND:process.execPath,REX_REA_ARGS:JSON.stringify([rea])},stderr:"inherit"});
 try{
  await client.connect(transport);
  const {tools}=await client.listTools();
  assert.ok(tools.some(t=>t.name==="rex_io"));
  assert.ok(tools.some(t=>t.name==="rex_contract"));
  assert.ok(!tools.some(t=>t.name==="fixture_analysis"||t.name.startsWith("rex_rea_")));
  const call=(name,args={})=>client.callTool({name,arguments:args});
  const status=JSON.parse((await call("rex_engine_status")).content[0].text);
  assert.equal(status.connected,true);assert.equal(status.providerToolCount,1);
  const discovered=JSON.parse((await call("rex_analysis_discover",{query:"fixture"})).content[0].text);
  assert.equal(discovered.tools[0].name,"fixture_analysis");
  const result=await call("rex_analysis_call",{tool:"fixture_analysis",arguments:{},artifactSha256:"a".repeat(64),claim:"fixture"});
  assert.notEqual(result.isError,true);assert.equal(result.content[0].text,"fixture result");
  assert.equal(JSON.parse(result.content.at(-1).text).observation.status,"inferred");
  const io={schemaVersion:1,cases:[{id:"one",input:1,status:"observed",output:2}]};
  assert.equal(JSON.parse((await call("rex_io",{reference:io,target:io})).content[0].text).pass,true);
 }finally{await client.close();}
});
