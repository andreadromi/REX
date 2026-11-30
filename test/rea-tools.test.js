import test from "node:test";
import assert from "node:assert/strict";
import {reaToolDefinitions} from "../src/rea-tools.js";

test("returns empty when REX_REA_COMMAND not set",async()=>{
  const defs=await reaToolDefinitions({});
  assert.deepEqual(defs,[]);
});

test("returns empty with empty REX_REA_COMMAND",async()=>{
  const defs=await reaToolDefinitions({REX_REA_COMMAND:""});
  assert.deepEqual(defs,[]);
});

test("returns empty when connection fails",async()=>{
  const defs=await reaToolDefinitions({REX_REA_COMMAND:"nonexistent-binary-9999"});
  assert.deepEqual(defs,[]);
});
