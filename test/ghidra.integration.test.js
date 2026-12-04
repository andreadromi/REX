import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm,mkdir} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {ghidraHeadless} from "../src/ghidra-headless.js";
import {ghidraQuery} from "../src/ghidra.js";
import {inspectArtifact} from "../src/artifact.js";
const run=promisify(execFile);
test("Ghidra headless exports original fixture and known call edge",{
  skip:process.env.REX_GHIDRA_TEST!=="1",timeout:480000
},async()=>{
  if(!process.env.GHIDRA_HOME)throw Error("Set GHIDRA_HOME to a trusted local installation");
  if(!["linux","darwin"].includes(process.platform))throw Error("This fixture runner supports Linux and macOS");
  const root=await mkdtemp(join(tmpdir(),"rex-ghidra-"));
  try{
    const source=fileURLToPath(new URL("../integrations/ghidra/fixture.c",import.meta.url));
    const scripts=fileURLToPath(new URL("../integrations/ghidra/",import.meta.url));
    const binary=join(root,"fixture"),reportFile=join(root,"report.json"),project=join(root,"project");
    await mkdir(project);
    await run(process.env.CC||"cc",["-O0","-g","-fno-inline",source,"-o",binary],{timeout:30000});
    await run(join(process.env.GHIDRA_HOME,"support","analyzeHeadless"),[
      project,"rex-test","-import",binary,"-scriptPath",scripts,"-postScript","RexExport.java",reportFile,"-analysisTimeoutPerFile","90","-readOnly"
    ],{timeout:180000,maxBuffer:8*1024*1024});
    const report=JSON.parse(await readFile(reportFile,"utf8"));
    const {sha256}=await inspectArtifact(binary);
    const result=ghidraQuery(report,{expectedSha256:sha256});
    assert.equal(result.identity,"matches_expected_digest");
    assert.equal(result.truncated,false);
    const named=name=>report.functions.find(f=>f.name===name||f.name==="_"+name);
    const middle=named("rex_fixture_middle"),leaf=named("rex_fixture_leaf");
    assert.ok(middle,"middle function must be recovered");assert.ok(leaf,"leaf function must be recovered");
    assert.ok(report.calls.some(c=>c.from===middle.id&&c.to===leaf.id),"expected static call edge");
    assert.ok(ghidraQuery(report,{focus:middle.id,expectedSha256:sha256}).callees.items.some(f=>f.id===leaf.id));
    const decoded=await ghidraHeadless({schemaVersion:1,approved:true,artifact:binary,expectedSha256:sha256,requested:[middle.id,leaf.id]});
    assert.equal(decoded.artifactSha256,sha256);
    assert.equal(decoded.decompilation.coverage.observed,2);
    assert.equal(decoded.decompilation.coverage.unknown,0);
    assert.deepEqual(decoded.decompilation.functions.map(f=>f.id),[middle.id,leaf.id]);
    for(const f of decoded.decompilation.functions)assert.ok(f.code.trim().length>0);
  }finally{await rm(root,{recursive:true,force:true});}
});
