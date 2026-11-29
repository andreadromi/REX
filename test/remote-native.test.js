import test from "node:test";
import {constants} from "node:fs";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm,symlink} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {createHash} from "node:crypto";
import {reportServer} from "../src/report-server.js";
import {remoteHealth,remoteNative} from "../src/remote.js";
const key="test-only-key-123456",env={REX_TEST_KEY:key};
const elf=()=>{const b=Buffer.alloc(64);b.set([127,69,76,70,2,1,1]);b.writeUInt16LE(62,18);b.writeUInt32LE(1,20);b.writeUInt16LE(64,52);return b;};
const sha=b=>createHash("sha256").update(b).digest("hex");
async function fixture(enabled,fn){const dir=await mkdtemp(join(tmpdir(),"rex-remote-native-")),server=reportServer({directory:dir,key,...(enabled?{nativeDirectory:dir}:{})});try{server.listen(0,"127.0.0.1");await once(server,"listening");await fn(dir,{baseUrl:"http://127.0.0.1:"+server.address().port,keyEnv:"REX_TEST_KEY",allowLoopbackHttp:true});}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}}
test("real authenticated native endpoint parses staged artifact on demand",{skip:!constants.O_NOFOLLOW},()=>fixture(true,async(dir,config)=>{const bytes=elf(),id=sha(bytes);await writeFile(join(dir,id),bytes);assert.ok((await remoteHealth(config,env)).providers.includes("native-analysis"));const result=await remoteNative(config,id,env);assert.equal(result.report.format,"ELF");assert.equal(result.report.artifactSha256,id);assert.equal(result.report.sectionTable,"absent");await assert.rejects(remoteNative(config,id,{REX_TEST_KEY:"wrong-key-12345678"}),/HTTP 401/);await assert.rejects(remoteNative(config,"0".repeat(64),env),/HTTP 404/);await assert.rejects(remoteNative(config,"../private",env),/SHA-256/);}));
test("digest mismatch and symlink are rejected",{skip:!constants.O_NOFOLLOW},()=>fixture(true,async(dir,config)=>{const bytes=elf(),id=sha(bytes);await writeFile(join(dir,"a".repeat(64)),bytes);await assert.rejects(remoteNative(config,"a".repeat(64),env),/HTTP 422/);await writeFile(join(dir,"other"),bytes);await symlink(join(dir,"other"),join(dir,id));await assert.rejects(remoteNative(config,id,env),/HTTP 422/);}));
test("native execution is disabled by default",()=>fixture(false,async(dir,config)=>{const bytes=elf(),id=sha(bytes);await writeFile(join(dir,id),bytes);assert.deepEqual((await remoteHealth(config,env)).providers,["ghidra-report"]);await assert.rejects(remoteNative(config,id,env),/HTTP 404/);}));

test("native endpoint fails closed on platforms without no-follow support",{skip:!!constants.O_NOFOLLOW},async()=>{const dir=await mkdtemp(join(tmpdir(),"rex-no-follow-"));try{assert.throws(()=>reportServer({directory:dir,key,nativeDirectory:dir}),/no-follow support/);}finally{await rm(dir,{recursive:true,force:true});}});
