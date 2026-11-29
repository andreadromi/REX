import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm,truncate} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {createHash} from "node:crypto";
import {comparePng} from "../src/adapters/png.js";
import {captureGoal,captureMissionStep} from "../src/goal-capture.js";
import {runtimeContract} from "../src/runtime-contract.js";
import {initMission} from "../src/mission-session.js";
async function fixture(fn){const root=await mkdtemp(join(tmpdir(),"rex-input-"));try{await fn(root);}finally{await rm(root,{recursive:true,force:true});}}
const sha=createHash("sha256").update(await readFile(process.execPath)).digest("hex");
const spec=()=>({schemaVersion:1,approved:true,executable:process.execPath,executableSha256:sha,cases:[{id:"one",args:["-e","process.stdout.write('ok')"]}]});
test("mission capture snapshots approval and arguments before asynchronous preflight",{skip:!["linux","darwin"].includes(process.platform)},()=>fixture(async root=>{const s=spec(),d=await captureGoal(s),dir=join(root,"mission"),m=await initMission(dir,d.policy);const pending=captureMissionStep(dir,s,{expectedPolicyHash:m.policyHash,expectedAttempt:0});s.approved=false;s.cases[0].args[1]="process.stdout.write('changed')";assert.equal((await pending).pass,true);}));
test("runtime contract rejects sparse and NUL arguments and contradictory unknown outputs",()=>{const capture={schemaVersion:1,provenance:{executableSha256:sha,platform:"linux",arch:"x64",environment:"minimal C locale, UTC, new working directory per case"},cases:[{id:"one",input:{args:["ok"]},status:"observed",output:{exitCode:0,stdoutBase64:"",stderrBase64:""}}]};const c=capture.cases[0];for(const args of [Array(1),["x\0y"]])assert.throws(()=>runtimeContract({...capture,cases:[{...c,input:{args}}]}),/Invalid runtime case/);assert.throws(()=>runtimeContract({...capture,cases:[{...c,status:"unknown"}]}),/cannot assert output/);const contract=runtimeContract(capture);c.input.args[0]="changed";assert.deepEqual(contract.scenarios[0].observations.io.cases[0].input.args,["ok"]);});
const header=(w=1,h=1)=>{const b=Buffer.alloc(33);Buffer.from("89504e470d0a1a0a","hex").copy(b);b.writeUInt32BE(13,8);b.write("IHDR",12);b.writeUInt32BE(w,16);b.writeUInt32BE(h,20);return b;};
test("PNG input validates both headers and file size before decoder invocation",()=>fixture(async root=>{const a=join(root,"a.png"),b=join(root,"b.png");await writeFile(a,header());let calls=0;const decodePng=()=>{calls++;return {width:1,height:1,data:Buffer.alloc(4)};};for(const bytes of [header(0,1),header(4001,4001),header().subarray(0,24),Buffer.alloc(33)]){await writeFile(b,bytes);await assert.rejects(comparePng(a,b,{}, {decodePng}),/PNG/);}await writeFile(b,header());await truncate(b,64000001);await assert.rejects(comparePng(a,b,{}, {decodePng}),/oversized/);assert.equal(calls,0);}));
test("PNG rejects mismatched decoder dimensions and compares valid decoded bytes",()=>fixture(async root=>{const a=join(root,"a.png"),b=join(root,"b.png");await writeFile(a,header());await writeFile(b,header());await assert.rejects(comparePng(a,b,{}, {decodePng:()=>({width:2,height:1,data:Buffer.alloc(8)})}),/dimensions mismatch/);let n=0;const decodePng=()=>({width:1,height:1,data:Buffer.alloc(4,n++?255:0)});assert.equal((await comparePng(a,b,{}, {decodePng})).pass,false);}));
