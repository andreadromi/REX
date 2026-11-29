import {lstat,mkdir,open,realpath,rmdir,unlink} from "node:fs/promises";
import {constants} from "node:fs";
import {join,isAbsolute,dirname} from "node:path";
import {fileURLToPath} from "node:url";
import {agentConfig,doctor} from "./setup.js";
const root=fileURLToPath(new URL("../",import.meta.url));
const paths={"claude-code":[".mcp.json",".claude/skills/rex-fidelity/SKILL.md"],cursor:[".cursor/mcp.json",".cursor/skills/rex-fidelity/SKILL.md"],codex:[".codex/config.toml",".agents/skills/rex-fidelity/SKILL.md"]};
async function info(path){try{return await lstat(path);}catch(e){if(e.code==="ENOENT")return null;throw e;}}
async function parents(base,relative,created=null){
  let dir=base;
  for(const part of relative.split("/").slice(0,-1)){
    dir=join(dir,part);let s=await info(dir);
    if(!s&&created){try{await mkdir(dir,{mode:0o700});created.push(dir);}catch(e){if(e.code!=="EEXIST")throw e;}s=await info(dir);}
    if(s&&(!s.isDirectory()||s.isSymbolicLink()))throw Error("Unsafe project directory: "+dir);
  }
}
export async function planAgentInstall(agent,project,{directory=root,node=process.execPath}={}){
  if(!Object.hasOwn(paths,agent)||typeof project!=="string"||!isAbsolute(project)||/[\x00-\x1f\x7f]/.test(project))throw Error("Supported agent and absolute project directory required");
  const base=await realpath(project),s=await lstat(base);
  if(!s.isDirectory()||base===dirname(base))throw Error("Expected a dedicated existing project directory");
  const rex=await realpath(directory);
  if(base===rex)throw Error("Choose a project separate from the REX installation");
  const config=agentConfig(agent,{directory:rex,node}),diagnostics=await doctor({directory:rex});
  if(!diagnostics.files.mcp||!diagnostics.files.skill)throw Error("REX installation files missing");
  const handle=await open(join(rex,"SKILL.md"),constants.O_RDONLY|(constants.O_NONBLOCK??0)|(constants.O_NOFOLLOW??0));
  let skill;
  try{
    const before=await handle.stat({bigint:true});
    if(!before.isFile()||before.size<1n||before.size>256000n)throw Error("Invalid or oversized REX skill document");
    const bytes=Buffer.alloc(Number(before.size));let offset=0;
    while(offset<bytes.length){const {bytesRead}=await handle.read(bytes,offset,bytes.length-offset,offset);if(!bytesRead)throw Error("REX skill changed during read");offset+=bytesRead;}
    const after=await handle.stat({bigint:true});if(before.size!==after.size||before.mtimeNs!==after.mtimeNs||before.ctimeNs!==after.ctimeNs)throw Error("REX skill changed during read");
    skill=new TextDecoder("utf-8",{fatal:true}).decode(bytes);
  }finally{await handle.close();}
  if(Buffer.byteLength(skill)>256000||!/^---\r?\nname: rex-fidelity\r?\n/.test(skill))throw Error("Invalid REX skill document");
  const files=[{path:paths[agent][0],content:config.content},{path:paths[agent][1],content:skill}],conflicts=[];
  for(const f of files){await parents(base,f.path);if(await info(join(base,f.path)))conflicts.push(f.path);}
  return {agent,project:base,files,conflicts,ready:conflicts.length===0,mcpDependencyResolved:diagnostics.dependencies.mcp==="resolved",scope:"project-only configuration; no dependency installation, permission approval or client verification"};
}
export async function installAgent(agent,project,options){
  const plan=await planAgentInstall(agent,project,options);
  if(!plan.ready)throw Error("Existing project files; merge manually: "+plan.conflicts.join(", "));
  const dirs=[],written=[];
  try{
    for(const f of plan.files){await parents(plan.project,f.path,dirs);const dest=join(plan.project,f.path);const handle=await open(dest,"wx",0o600);written.push(dest);try{await handle.writeFile(f.content,"utf8");}finally{await handle.close();}}
  }catch(e){const cleanup=[];for(const p of written.reverse())try{await unlink(p);}catch(err){cleanup.push(err.message);}for(const p of dirs.reverse())try{await rmdir(p);}catch(err){if(err.code!=="ENOTEMPTY")cleanup.push(err.message);}if(cleanup.length)throw Error(e.message+"; rollback incomplete: "+cleanup.join("; "));throw e;}
  return {agent,project:plan.project,files:plan.files.map(f=>f.path),mcpDependencyResolved:plan.mcpDependencyResolved,clientVerified:false,scope:plan.scope};
}
