import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {mkdtemp,rm,writeFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {initMission,recordMission} from "../src/mission-session.js";
const hook=fileURLToPath(new URL("../integrations/claude-code/auto-loop-hook.js",import.meta.url));
const target=v=>({schemaVersion:1,scenarios:[{id:"run",required:["io"],observations:{io:{schemaVersion:1,cases:[{id:"one",input:"x",status:"observed",output:v}]}}}]});
async function fixture(fn){const root=await mkdtemp(join(tmpdir(),"rex-hook-"));try{const dir=join(root,"mission"),m=await initMission(dir,{schemaVersion:1,reference:target(1)},{maxAttempts:2});const env={...process.env,REX_AUTO_LOOP:"1",REX_MISSION_DIR:dir,REX_MISSION_POLICY_HASH:m.policyHash};const run=(over={},event={hook_event_name:"Stop"})=>{const r=spawnSync(process.execPath,[hook],{env:{...env,...over},input:JSON.stringify(event),encoding:"utf8",timeout:5000});assert.equal(r.status,0,r.stderr);return r;};await fn(dir,run);}finally{await rm(root,{recursive:true,force:true});}}
test("hook is opt-in and checks the mission pin",()=>fixture(async(dir,run)=>{assert.equal(run({REX_AUTO_LOOP:"0"}).stdout,"");const r=run({REX_MISSION_POLICY_HASH:"0".repeat(64)});assert.equal(r.stdout,"");assert.match(r.stderr,/hash mismatch/);}));
test("continuation once per attempt, then real progress unlocks next prompt",()=>fixture(async(dir,run)=>{assert.equal(JSON.parse(run().stdout).decision,"block");const duplicate=run({}, {hook_event_name:"Stop",stop_hook_active:true});assert.equal(duplicate.stdout,"");assert.match(duplicate.stderr,/incomplete/);await recordMission(dir,{target:target(0)});assert.equal(JSON.parse(run({}, {hook_event_name:"Stop",stop_hook_active:true}).stdout).decision,"block");await recordMission(dir,{target:target(1)});assert.equal(run().stdout,"");}));
test("budget exhaustion ends continuation without success",()=>fixture(async(dir,run)=>{await recordMission(dir,{target:target(0)});await recordMission(dir,{target:target(0)});const r=run();assert.equal(r.stdout,"");assert.match(r.stderr,/stopped incomplete/);}));
test("operator cancellation and unexpected hook events never block",()=>fixture(async(dir,run)=>{assert.equal(run({}, {hook_event_name:"PreToolUse"}).stdout,"");await writeFile(join(dir,"loop.cancel"),"");const r=run();assert.equal(r.stdout,"");assert.match(r.stderr,/cancelled/);}));
