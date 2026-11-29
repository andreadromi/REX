import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,writeFile,chmod,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {initialize,evaluate,loadSession} from "../src/session.js";
const reference=JSON.parse(await readFile(new URL("../examples/reference.json",import.meta.url),"utf8"));
const target=JSON.parse(await readFile(new URL("../examples/target.json",import.meta.url),"utf8"));
test("baseline integrity, repeated evaluation and completion",async()=>{
  const root=await mkdtemp(join(tmpdir(),"rex-"));
  try{
    const dir=join(root,"session");
    await initialize(dir,reference);
    const a=await evaluate(dir,target);
    assert.equal(a.pass,false);
    assert.equal((await evaluate(dir,target)).iteration,1);
    assert.equal((await evaluate(dir,reference)).decision.action,"complete");
    const p=join(dir,"reference.json");
    await chmod(p,0o600);
    await writeFile(p,"{}");
    await assert.rejects(loadSession(dir),/integrity/);
  }finally{await rm(root,{recursive:true,force:true});}
});
