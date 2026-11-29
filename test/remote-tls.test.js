import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,readFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {createServer} from "node:https";
import {createHash} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {once} from "node:events";
import {reportServer} from "../src/report-server.js";
const run=promisify(execFile),cli=fileURLToPath(new URL("../src/cli.js",import.meta.url));
test("real TLS with trusted certificate, authenticated CLI, and rejection of untrusted certificates and bad keys",{skip:process.env.REX_TLS_TEST!=="1",timeout:30000},async()=>{
  const dir=await mkdtemp(join(tmpdir(),"rex-tls-"));let tls;
  try{
    const cert=join(dir,"cert.pem"),privateKey=join(dir,"key.pem"),apiKey="fixture-only-key-123456789";
    await run("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-keyout",privateKey,"-out",cert,"-subj","/CN=127.0.0.1","-addext","subjectAltName=IP:127.0.0.1"],{timeout:10000});
    const b=Buffer.alloc(64);b.set([127,69,76,70,2,1,1]);b.writeUInt16LE(62,18);b.writeUInt32LE(1,20);b.writeUInt16LE(64,52);
    const sha=createHash("sha256").update(b).digest("hex");await writeFile(join(dir,sha),b);
    await writeFile(join(dir,sha+".json"),JSON.stringify({schemaVersion:1,producer:"Ghidra RexExport",program:{name:"fixture",language:"x86",format:"ELF",sha256:sha},truncated:false,functions:[{id:"a",name:"main",external:false}],calls:[]}));
    const handler=reportServer({directory:dir,nativeDirectory:dir,key:apiKey}).listeners("request")[0];
    tls=createServer({key:await readFile(privateKey),cert:await readFile(cert),minVersion:"TLSv1.2"},handler);tls.listen(0,"127.0.0.1");await once(tls,"listening");
    const config=join(dir,"config.json");await writeFile(config,JSON.stringify({baseUrl:"https://127.0.0.1:"+tls.address().port,keyEnv:"REX_FIXTURE_KEY",timeoutMs:3000}));
    const env={...process.env,REX_FIXTURE_KEY:apiKey};delete env.NODE_TLS_REJECT_UNAUTHORIZED;delete env.NODE_EXTRA_CA_CERTS;delete env.NODE_OPTIONS;
    const trusted={...env,NODE_EXTRA_CA_CERTS:cert};
    const call=async(args,e=trusted)=>JSON.parse((await run(process.execPath,[cli,...args],{env:e,timeout:10000,maxBuffer:1024*1024})).stdout);
    assert.deepEqual((await call(["remote-check",config])).providers,["ghidra-report","native-analysis"]);
    const native=await call(["remote-native",config,sha]);assert.equal(native.report.artifactSha256,sha);assert.equal(native.report.format,"ELF");
    const graph=await call(["remote-ghidra",config,join(dir,sha)]);assert.equal(graph.identity,"matches_expected_digest");
    await assert.rejects(call(["remote-check",config],env),e=>e.code===2&&/request failed/.test(e.stderr));
    await assert.rejects(call(["remote-check",config],{...trusted,REX_FIXTURE_KEY:"incorrect-fixture-key-123"}),e=>e.code===2&&/HTTP 401/.test(e.stderr));
    await assert.rejects(call(["remote-native",config,"0".repeat(64)]),e=>e.code===2&&/HTTP 404/.test(e.stderr));
  }finally{if(tls){tls.closeAllConnections();await new Promise(resolve=>tls.close(resolve));}await rm(dir,{recursive:true,force:true});}
});
