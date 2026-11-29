import {access,readFile,mkdir,writeFile} from "node:fs/promises";
import {createRequire} from "node:module";
import {fileURLToPath} from "node:url";
import {join,isAbsolute} from "node:path";
const root=fileURLToPath(new URL("../",import.meta.url));
const available=async p=>{try{await access(p);return true;}catch{return false;}};
export async function doctor({directory=root}={}){
  if(!isAbsolute(directory))throw Error("Expected absolute REX directory");
  const nodeMajor=Number(process.versions.node.split(".")[0]),require=createRequire(join(directory,"package.json"));
  const resolve=name=>{try{require.resolve(name);return "resolved";}catch{return "missing_or_unresolvable";}};
  const files={cli:await available(join(directory,"src","cli.js")),mcp:await available(join(directory,"src","mcp.js")),skill:await available(join(directory,"SKILL.md"))};
  const dependencies={mcp:resolve("@modelcontextprotocol/sdk/server/index.js"),playwright:resolve("playwright"),png:resolve("pngjs")};
  return {node:process.versions.node,platform:process.platform,arch:process.arch,files,dependencies,coreAvailable:nodeMajor>=20&&files.cli,mcpCandidate:nodeMajor>=20&&files.mcp&&dependencies.mcp==="resolved",nativeCapture:process.platform==="darwin"?"requires permissions and helper validation":"not supported by current native UI adapter",scope:"file and module resolution checks only; no MCP handshake, browser launch, installation or external analyzer execution"};
}
export function agentConfig(agent,{directory=root,node=process.execPath}={}){
  if(!isAbsolute(directory)||!isAbsolute(node)||/[\u0000-\u001f\u007f]/.test(directory+node))throw Error("Expected absolute executable and REX paths without control characters");
  const server={command:node,args:[join(directory,"src","mcp.js")]};
  if(agent==="claude-code"||agent==="cursor")return {filename:agent==="claude-code"?"claude-mcp.json":"cursor-mcp.json",content:JSON.stringify({mcpServers:{rex:server}},null,2)+"\n"};
  if(agent==="codex")return {filename:"codex-config.toml",content:"[mcp_servers.rex]\ncommand = "+JSON.stringify(server.command)+"\nargs = ["+JSON.stringify(server.args[0])+"]\n"};
  throw Error("Supported agents: claude-code, codex, cursor");
}
export async function prepareAgent(agent,output,{directory=root,node=process.execPath}={}){
  const config=agentConfig(agent,{directory,node});
  if(!await available(join(directory,"src","mcp.js")))throw Error("REX MCP entrypoint is missing");
  const skill=await readFile(join(directory,"SKILL.md"),"utf8");
  await mkdir(output,{recursive:false,mode:0o700});
  await writeFile(join(output,config.filename),config.content,{flag:"wx",mode:0o600});
  await writeFile(join(output,"SKILL.md"),skill,{flag:"wx",mode:0o600});
  return {agent,files:[config.filename,"SKILL.md"],readyForReview:true,scope:"configuration fragments only; merge manually into the chosen agent; existing configurations not changed"};
}
