import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import {remoteConfig,remoteHealth,remoteGhidra} from "../src/remote.js";
import {reportServer} from "../src/report-server.js";
const key="test-only-key-123456",sha="a".repeat(64),env={REX_TEST_KEY:key};
const base={baseUrl:"https://example.test",keyEnv:"REX_TEST_KEY"};
const fixture={schemaVersion:1,producer:"Ghidra RexExport",program:{name:"fixture",language:"x86:LE:64:default",format:"ELF",sha256:sha},truncated:false,functions:[{id:"a",name:"main",external:false}],calls:[]};
test("reject insecure or ambiguous endpoints and literal keys",()=>{
  for(const baseUrl of ["http://example.test","https://user:pass@example.test","https://example.test/path","https://example.test?key=secret","http://127.0.0.1"])assert.throws(()=>remoteConfig({...base,baseUrl},env));
  assert.throws(()=>remoteConfig({...base,key},env));assert.throws(()=>remoteConfig(base,{}));
});
test("authenticated HTTP loopback: health, report identity, missing report and wrong key",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"rex-remote-"));
  const server=reportServer({directory:dir,key});
  try{
    await writeFile(join(dir,sha+".json"),JSON.stringify(fixture));
    server.listen(0,"127.0.0.1");await once(server,"listening");
    const config={...base,baseUrl:"http://127.0.0.1:"+server.address().port,allowLoopbackHttp:true};
    assert.equal((await remoteHealth(config,env)).status,"reachable");
    const report=await remoteGhidra(config,sha,{focus:"a"},env);assert.equal(report.identity,"matches_expected_digest");assert.equal(report.focus.id,"a");
    await assert.rejects(remoteGhidra(config,"b".repeat(64),{},env),/HTTP 404/);
    await assert.rejects(remoteHealth(config,{REX_TEST_KEY:"incorrect-key-123456"}),/HTTP 401/);
    await writeFile(join(dir,sha+".json"),JSON.stringify({...fixture,program:{...fixture.program,sha256:"b".repeat(64)}}));
    await assert.rejects(remoteGhidra(config,sha,{},env),/HTTP 422/);
    assert.equal((await fetch(config.baseUrl+"/v1/health",{method:"POST",headers:{Authorization:"Bearer "+key}})).status,405);
    assert.equal((await fetch(config.baseUrl+"/v1/ghidra/reports/not-a-hash",{headers:{Authorization:"Bearer "+key}})).status,404);
    await assert.rejects(remoteGhidra(config,"../private",{},env),/SHA-256/);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await rm(dir,{recursive:true,force:true});}
});
