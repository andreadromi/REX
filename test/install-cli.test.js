import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,readFile,rm,stat,realpath} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
const root=fileURLToPath(new URL("../",import.meta.url)),cli=join(root,"src","cli.js");
function invoke(args,status=0){const r=spawnSync(process.execPath,[cli,...args],{encoding:"utf8",timeout:15000,maxBuffer:1024*1024});assert.ifError(r.error);assert.equal(r.status,status,r.stderr||r.stdout);return r;}
const run=args=>JSON.parse(invoke(args).stdout);
test("actual CLI installs project-local configurations and original skill for all three agents",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"rex-install-cli-"));try{
    const skill=await readFile(join(root,"SKILL.md"),"utf8"),entry=join(await realpath(root),"src","mcp.js");
    const doctor=run(["doctor"]);assert.equal(doctor.coreAvailable,true);assert.equal(doctor.files.mcp,true);assert.equal(doctor.files.skill,true);
    for(const [agent,config,skillPath] of [["claude-code",".mcp.json",".claude/skills/rex-fidelity/SKILL.md"],["codex",".codex/config.toml",".agents/skills/rex-fidelity/SKILL.md"],["cursor",".cursor/mcp.json",".cursor/skills/rex-fidelity/SKILL.md"]]){
      const project=join(dir,agent+" project");await mkdir(project);
      const plan=run(["plan-agent-install",agent,project]);assert.equal(plan.ready,true);assert.deepEqual(plan.files.map(f=>f.path),[config,skillPath]);await assert.rejects(stat(join(project,config)),{code:"ENOENT"});
      const result=run(["install-agent",agent,project]);assert.deepEqual(result.files,[config,skillPath]);assert.equal(result.clientVerified,false);
      const original=await readFile(join(project,config),"utf8");assert.equal(original,plan.files[0].content);assert.equal(await readFile(join(project,skillPath),"utf8"),skill);
      if(agent==="codex")assert.ok(original.includes(JSON.stringify(entry)));else assert.deepEqual(JSON.parse(original).mcpServers.rex,{command:process.execPath,args:[entry]});
      assert.equal(run(["plan-agent-install",agent,project]).ready,false);assert.match(invoke(["install-agent",agent,project],2).stderr,/Existing project files/);assert.equal(await readFile(join(project,config),"utf8"),original);
    }
  }finally{await rm(dir,{recursive:true,force:true});}
});
