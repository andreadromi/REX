import test from "node:test";
import assert from "node:assert/strict";
import {reaToolDefinitions} from "../src/rea-tools.js";
import {invokeTool} from "../src/mcp-arguments.js";
test("returns empty when REX_REA_COMMAND not set",async()=>assert.deepEqual(await reaToolDefinitions({}),[]));
test("returns empty with empty REX_REA_COMMAND",async()=>assert.deepEqual(await reaToolDefinitions({REX_REA_COMMAND:""}),[]));
test("connection failure is reported through status without removing unified tools",async()=>{
 const defs=await reaToolDefinitions({REX_REA_COMMAND:"nonexistent-binary-9999"});
 assert.equal(defs.length,3);
 const status=await invokeTool(defs,{name:"rex_engine_status",arguments:{}});
 assert.equal(JSON.parse(status.content[0].text).connected,false);
});
