import {connectRea,reaCachedTools,callRea,reaConnected} from "./rea-bridge.js";
import {createHash} from "node:crypto";

function categorize(name){
  if(/adb|android|apk|apktool|dex/.test(name))return "android";
  if(/web|browser|electron|javascript|wasm/.test(name))return "web";
  if(/frida/.test(name))return "frida";
  if(/gdb/.test(name))return "gdb";
  if(/rizin|cutter/.test(name))return "rizin";
  if(/managed|nuget|maven|il2cpp|jeb/.test(name))return "managed";
  if(/firmware|uefi|devicetree/.test(name))return "firmware";
  if(/build/.test(name))return "build";
  if(/evidence|reconstruction|obligation/.test(name))return "evidence";
  if(/swift|objc|apple|dart|flutter/.test(name))return "apple";
  if(/packet|pcap|signal/.test(name))return "network";
  return "binary";
}

export async function reaToolDefinitions(env=process.env){
  const command=env.REX_REA_COMMAND;
  if(!command)return [];
  const args=env.REX_REA_ARGS?env.REX_REA_ARGS.split(",").map(s=>s.trim()).filter(Boolean):[];
  if(!reaConnected()){
    try{await connectRea(command,args);}
    catch{return [];}
  }
  const tools=reaCachedTools();
  return tools.map(tool=>{
    const rexName="rex_rea_"+tool.name;
    const category=categorize(tool.name);
    return [
      rexName,
      "[REA:"+category+"] "+(tool.description||tool.name),
      tool.inputSchema||{type:"object",properties:{},required:[],additionalProperties:false},
      async(args)=>{
        const start=Date.now();
        const result=await callRea(tool.name,args);
        const elapsed=Date.now()-start;
        const content=(result.content||[]).filter(c=>c.type==="text").map(c=>{try{return JSON.parse(c.text);}catch{return c.text;}});
        const payload=content.length===1?content[0]:content;
        const digest=createHash("sha256").update(JSON.stringify(payload)).digest("hex");
        return {
          provider:"rea",tool:tool.name,category,
          result:payload,
          evidence:{provider:"rex-rea-bridge",tool:tool.name,resultDigest:digest,elapsedMs:elapsed,timestamp:new Date().toISOString()},
          scope:"REA analysis via REX fidelity bridge; evidence chain tracked"
        };
      },
      {passthrough:true}
    ];
  });
}
