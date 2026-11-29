import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
const cli=fileURLToPath(new URL("../src/cli.js",import.meta.url));
const example=name=>fileURLToPath(new URL("../examples/"+name+".json",import.meta.url));
function invoke(args,expected=0){
  const r=spawnSync(process.execPath,[cli,...args],{encoding:"utf8",timeout:20000,maxBuffer:8*1024*1024});
  assert.ifError(r.error);assert.equal(r.status,expected,r.stderr||r.stdout);return r;
}
const run=(args,expected=0)=>JSON.parse(invoke(args,expected).stdout);
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"rex-cli-integration-"));try{await fn(dir);}finally{await rm(dir,{recursive:true,force:true});}}
const write=async(path,obj)=>{await writeFile(path,JSON.stringify(obj));return path;};
test("actual CLI entrypoint help, positive and negative gates, invalid input",()=>{
  assert.match(invoke(["--help"]).stdout,/capture-mission-step/);
  assert.equal(run(["gate",example("reference"),example("reference")]).pass,true);
  assert.equal(run(["gate",example("reference"),example("target")],1).pass,false);
  assert.match(invoke(["unknown-command"],2).stderr,/REX:/);
});
test("actual CLI captures a trusted reference, corrects target, catches regression and stale attempt",{skip:!["linux","darwin"].includes(process.platform)},()=>fixture(async dir=>{
  const reference=join(dir,"reference.sh"),target=join(dir,"target.sh"),refSpec=join(dir,"reference.json"),targetSpec=join(dir,"target.json"),mission=join(dir,"mission");
  const spec=async(path,n)=>{const body='#!/bin/sh\nprintf "%s\\n" "$(( $1 * '+n+' ))"\n';await writeFile(path,body,{mode:0o700});return {schemaVersion:1,approved:true,executable:path,executableSha256:createHash("sha256").update(await readFile(path)).digest("hex"),cases:[{id:"two",args:["2"]},{id:"three",args:["3"]}]};};
  const draft=run(["capture-goal",await write(refSpec,await spec(reference,2))]);assert.equal(draft.readyForApproval,true);assert.equal(draft.approvalRequired,true);
  const manifest=run(["mission-init",mission,await write(join(dir,"policy.json"),draft.policy)]);
  const step=(attempt,expected)=>run(["capture-mission-step",mission,targetSpec,manifest.policyHash,String(attempt)],expected);
  await write(targetSpec,await spec(target,3));assert.equal(step(0,1).pass,false);assert.equal(run(["next-iteration",mission]).decision,"continue");
  await write(targetSpec,await spec(target,2));assert.equal(step(1,0).pass,true);assert.equal(run(["next-iteration",mission]).decision,"complete");
  assert.match(invoke(["capture-mission-step",mission,targetSpec,manifest.policyHash,"1"],2).stderr,/attempt changed/);
  await write(targetSpec,await spec(target,3));assert.equal(step(2,1).pass,false);assert.equal(run(["mission-status",mission],1).attempt,3);assert.equal(run(["next-iteration",mission]).decision,"continue");
}));
