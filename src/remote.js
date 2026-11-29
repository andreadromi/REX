import {ghidraQuery} from "./ghidra.js";
const digest=x=>typeof x==="string"&&/^[a-f0-9]{64}$/i.test(x);
export function remoteConfig(config,env=process.env){
  if(!config||typeof config!=="object"||Array.isArray(config)||Object.keys(config).some(k=>!["baseUrl","keyEnv","allowLoopbackHttp","timeoutMs"].includes(k)))throw Error("Invalid remote configuration");
  const url=new URL(config.baseUrl);
  const loopback=["127.0.0.1","[::1]","localhost"].includes(url.hostname);
  if(url.username||url.password||url.search||url.hash||url.pathname!=="/"||!(url.protocol==="https:"||url.protocol==="http:"&&loopback&&config.allowLoopbackHttp===true))throw Error("Use a trusted HTTPS origin (HTTP only for explicitly enabled loopback tests)");
  if(typeof config.keyEnv!=="string"||!/^REX_[A-Z0-9_]+_KEY$/.test(config.keyEnv))throw Error("Specify a REX_*_KEY environment variable");
  const key=env[config.keyEnv];
  if(typeof key!=="string"||!/^[A-Za-z0-9._~-]{16,512}$/.test(key))throw Error("Remote API key is missing or invalid");
  const timeoutMs=config.timeoutMs??15000;
  if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>60000)throw Error("Invalid remote timeout");
  return {origin:url.origin,key,timeoutMs};
}
async function request(config,path,env){
  const {origin,key,timeoutMs}=remoteConfig(config,env);
  try{
    const response=await fetch(origin+path,{headers:{Authorization:"Bearer "+key,Accept:"application/json"},redirect:"error",signal:AbortSignal.timeout(timeoutMs),cache:"no-store"});
    if(!response.ok){await response.body?.cancel();throw Error("HTTP "+response.status);}
    if(!/^application\/json(?:\s*;|$)/i.test(response.headers.get("content-type")??"")){await response.body?.cancel();throw Error("Invalid content type");}
    const max=16*1024*1024,reader=response.body.getReader(),chunks=[];let total=0;
    try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>max){await reader.cancel();throw Error("Response too large");}chunks.push(value);}}
    finally{reader.releaseLock();}
    return JSON.parse(Buffer.concat(chunks,total).toString("utf8"));
  }catch(e){if(/^HTTP \d{3}$|^Invalid content type$|^Response too large$/.test(e.message))throw Error("Remote provider: "+e.message);throw Error("Remote provider request failed or timed out");}
}
export async function remoteHealth(config,env){
  const result=await request(config,"/v1/health",env);
  if(result?.protocol!==1||result?.status!=="ok"||!Array.isArray(result.providers)||!result.providers.includes("ghidra-report"))throw Error("Incompatible remote provider protocol");
  return {protocol:1,status:"reachable",providers:["ghidra-report",...(result.providers.includes("native-analysis")?["native-analysis"]:[])],scope:"authenticated endpoint capabilities; analyzer execution not verified"};
}
export async function remoteGhidra(config,sha256,options={},env){
  if(!digest(sha256))throw Error("Expected an artifact SHA-256");
  const sha=sha256.toLowerCase();
  const report=await request(config,"/v1/ghidra/reports/"+sha,env);
  return ghidraQuery(report,{...options,expectedSha256:sha});
}
export async function remoteNative(config,sha256,env){
  if(!digest(sha256))throw Error("Expected an artifact SHA-256");
  const sha=sha256.toLowerCase(),report=await request(config,"/v1/native/analysis/"+sha,env);
  const providers=new Map([["ELF","rex-elf"],["PE","rex-pe"],["Mach-O","rex-macho"],["Mach-O universal","rex-universal"]]);
  if(report?.schemaVersion!==1||report.artifactSha256!==sha||!providers.has(report.format)||providers.get(report.format)!==report.provider||!Number.isSafeInteger(report.fileSizeBytes)||report.fileSizeBytes<4||report.fileSizeBytes>64*1024*1024)throw Error("Invalid native provider report or digest mismatch");
  return {report,identity:"matches_requested_digest_label",scope:"trusted remote report; client checks envelope and digest label, not independent parsing"};
}
