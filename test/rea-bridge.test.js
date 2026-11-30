import test from "node:test";
import assert from "node:assert/strict";
import {connectRea,reaConnected,reaCachedTools,callRea,disconnectRea} from "../src/rea-bridge.js";

test("reaConnected returns false before connection",()=>{
  assert.equal(reaConnected(),false);
});

test("reaCachedTools returns empty before connection",()=>{
  assert.deepEqual(reaCachedTools(),[]);
});

test("callRea throws when not connected",async()=>{
  await assert.rejects(callRea("any_tool",{}),/not connected/);
});

test("connectRea rejects missing command",async()=>{
  await assert.rejects(connectRea(""),/command required/);
  await assert.rejects(connectRea(null),/command required/);
  await assert.rejects(connectRea(undefined),/command required/);
});

test("connectRea rejects invalid args",async()=>{
  await assert.rejects(connectRea("node",[123]),/args must be strings/);
  await assert.rejects(connectRea("node","not-array"),/args must be strings/);
});

test("callRea rejects empty tool name with connection error first",async()=>{
  await assert.rejects(callRea("",{}),/not connected/);
  await assert.rejects(callRea(null,{}),/not connected/);
});

test("disconnectRea is safe when not connected",async()=>{
  await disconnectRea();
  assert.equal(reaConnected(),false);
});
