import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {initMission,missionStatus} from "../src/mission-session.js";
import {missionTools} from "../src/mission-tools.js";
const target=v=>({schemaVersion:1,scenarios:[{id:"cli",required:["io"],observations:{io:{schemaVersion:1,cases:[{id:"one",input:"x",status:"observed",output:v}]}}}]});
async function fixture(fn){const root=await mkdtemp(join(tmpdir(),"rex-mission-tools-"));try{const dir=join(root,"mission"),manifest=await initMission(dir,{schemaVersion:1,reference:target(1)});await fn(dir,{REX_MISSION_DIR:dir,REX_MISSION_POLICY_HASH:manifest.policyHash});}finally{await rm(root,{recursive:true,force:true});}}
const bind=async env=>Object.fromEntries((await missionTools(env)).map(([name,,,handler])=>[name,handler]));
test("no persistent mission tools without operator configuration",async()=>{assert.deepEqual(await missionTools({}),[]);await assert.rejects(missionTools({REX_MISSION_MODE:"write"}));});
test("read-only is default and arbitrary paths are rejected",()=>fixture(async(dir,env)=>{
 const t=await bind(env);assert.deepEqual(Object.keys(t),["rex_mission_status","rex_next_iteration"]);assert.equal((await t.rex_mission_status({})).attempt,0);await assert.rejects(t.rex_mission_status({dir:"/tmp"}),/Unexpected/);
}));
test("write mode resumes mission with optimistic attempt check",()=>fixture(async(dir,env)=>{
 const t=await bind({...env,REX_MISSION_MODE:"write"});assert.equal((await t.rex_mission_record({input:{target:target(0)},expectedAttempt:0})).decision,"correct");
 await assert.rejects(t.rex_mission_record({input:{target:target(1)},expectedAttempt:0}),/attempt changed/);
 const restarted=await bind({...env,REX_MISSION_MODE:"write"});assert.equal((await restarted.rex_mission_status({})).attempt,1);
 assert.equal((await restarted.rex_mission_record({input:{target:target(1)},expectedAttempt:1})).pass,true);assert.equal((await missionStatus(dir)).attempt,2);
}));
test("policy pin and valid startup mode mandatory",()=>fixture(async(dir,env)=>{
 await assert.rejects(missionTools({...env,REX_MISSION_POLICY_HASH:"0".repeat(64)}),/hash mismatch/);await assert.rejects(missionTools({...env,REX_MISSION_MODE:"automatic"}));await assert.rejects(missionTools({REX_MISSION_DIR:dir}));
}));
test("record cannot select a path, change policy or omit attempt",()=>fixture(async(dir,env)=>{
 const t=await bind({...env,REX_MISSION_MODE:"write"});for(const args of [{input:{target:target(1)}},{input:{target:target(1)},expectedAttempt:0,dir:"/tmp"},{input:{target:target(1)},expectedAttempt:0,policyHash:"0".repeat(64)}])await assert.rejects(t.rex_mission_record(args));assert.equal((await missionStatus(dir)).attempt,0);
}));
