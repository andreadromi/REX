import {createReaBridge} from "./rea-bridge.js";
import {createHash} from "node:crypto";
const schema=(properties,required=[])=>({type:"object",properties,required,additionalProperties:false});
const string={type:"string"},object={type:"object"};
const digest=value=>createHash("sha256").update(JSON.stringify(value)).digest("hex");
function configuration(env){
  const command=env.REX_REA_COMMAND;
  if(!command)return null;
  const raw=env.REX_REA_ARGS;
  let args=[];
  if(raw){
    args=raw.trim().startsWith("[")?JSON.parse(raw):raw.split(",").map(s=>s.trim()).filter(Boolean);
    if(!Array.isArray(args)||!args.every(a=>typeof a==="string"))throw Error("REX_REA_ARGS must be a JSON array of strings");
  }
  return {command,args};
}

// REX owns discovery, dispatch and evidence; REA is an optional acquisition provider.
// Never publish hundreds of provider-specific tools in the agent's default catalog.
export async function reaToolDefinitions(env=process.env,bridge=createReaBridge(),coreNames=[]){
  if(!env.REX_REA_COMMAND)return [];
  let config,error=null;
  try{config=configuration(env);}catch(e){error=e.message;}
  const ensure=async()=>{
    if(!config)throw Error(error||"REA not configured");
    if(!bridge.connected())await bridge.connect(config.command,config.args);
    return bridge.cachedTools();
  };
  const status=async()=>{
    try{const tools=await ensure();return {engine:"REX",provider:"REA",connected:true,providerToolCount:tools.length,coreTools:coreNames,workflow:["rex_compile_goal","rex_providers","rex_analysis_discover","rex_analysis_call","rex_fuse","rex_contract","rex_audit"],scope:"Provider availability is not proof of analysis or fidelity."};}
    catch(e){return {engine:"REX",provider:"REA",connected:false,providerToolCount:0,coreTools:coreNames,error:e.message,scope:"REX core remains available; retry provider discovery after fixing configuration."};}
  };
  const discover=async({query="",offset=0,limit=20})=>{
    const all=await ensure(),q=query.toLowerCase().trim();
    const found=all.filter(t=>!q||(t.name+" "+(t.description||"")).toLowerCase().includes(q));
    return {engine:"REX",provider:"REA",total:found.length,offset,nextOffset:offset+limit<found.length?offset+limit:null,tools:found.slice(offset,offset+limit).map(t=>({name:t.name,description:t.description||"",inputSchema:t.inputSchema})),scope:"Discovery only; use approved tools on authorized targets."};
  };
  const call=async({tool,arguments:args,artifactSha256,claim})=>{
    if(!/^[a-fA-F0-9]{64}$/.test(artifactSha256))throw Error("Expected SHA-256 of the authorized artifact");
    if(!claim.trim()||claim.length>256)throw Error("Claim must contain 1–256 characters");
    await ensure();
    const started=Date.now(),result=await bridge.call(tool,args);
    const resultDigest=digest(result),inputDigest=digest(args);
    // This attests the returned response, NOT the truth of a provider claim or the artifact identity.
    const observation={id:"rea-response-"+digest({tool,inputDigest,resultDigest,artifactSha256:artifactSha256.toLowerCase(),claim}),claim,provider:"rea",source:"sha256:"+resultDigest,artifactSha256:artifactSha256.toLowerCase(),status:"inferred",value:{tool,inputDigest,resultDigest}};
    if(result.isError){observation.status="unknown";delete observation.value;}
    const metadata={engine:"REX",provider:"REA",tool,elapsedMs:Date.now()-started,inputDigest,resultDigest,artifactScope:"caller-supplied, not independently verified",observation,next:"Use rex_fuse with independently measured observations, then rex_contract and rex_audit. Do not promote provider output to observed automatically."};
    return {...result,content:[...(result.content||[]),{type:"text",text:JSON.stringify(metadata)}]};
  };
  return [
    ["rex_engine_status","Check the unified REX engine, core capabilities and REA acquisition provider. Start here; REA is subordinate to REX.",schema({}),status],
    ["rex_analysis_discover","Find optional analysis capabilities inside REX; returns exact provider input schemas. Search by capability, then use rex_analysis_call.",schema({query:string,offset:{type:"integer",minimum:0},limit:{type:"integer",minimum:1,maximum:50}}),discover],
    ["rex_analysis_call","Run a discovered provider tool on an authorized artifact and return original content plus REX evidence metadata. Never establishes fidelity or writes a mission automatically.",schema({tool:string,arguments:object,artifactSha256:string,claim:string},["tool","arguments","artifactSha256","claim"]),call,{mcpResult:true}]
  ];
}
