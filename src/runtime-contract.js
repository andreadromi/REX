import {ioParity} from "./io-parity.js";
const validBase64=s=>typeof s==="string"&&s.length<=87384&&Buffer.from(s,"base64").toString("base64")===s;
export function runtimeContract(capture,{scenario="runtime"}={}){
  const p=capture?.provenance;
  if(capture?.schemaVersion!==1||!p||typeof p.executableSha256!=="string"||!/^[a-f0-9]{64}$/i.test(p.executableSha256)||!["linux","darwin"].includes(p.platform)||typeof p.arch!=="string"||!p.arch||p.environment!=="minimal C locale, UTC, new working directory per case"||typeof scenario!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(scenario)||!Array.isArray(capture.cases)||!capture.cases.length||capture.cases.length>20)throw Error("Invalid runtime capture or scenario");
  const cases=capture.cases.map(c=>{
    if(!c||!Array.isArray(c.input?.args)||c.input.args.length>32||!Array.from(c.input.args).every(a=>typeof a==="string"&&a.length<=2048&&!a.includes("\0"))||!["observed","unknown"].includes(c.status))throw Error("Invalid runtime case");
    const input={args:[...c.input.args],platform:p.platform,arch:p.arch,environment:p.environment};
    if(c.status==="unknown"){if(Object.hasOwn(c,"output"))throw Error("Unknown runtime case cannot assert output");return {id:c.id,input,status:"unknown"};}
    const o=c.output;
    if(!o||!Number.isInteger(o.exitCode)||o.exitCode<0||o.exitCode>255||!validBase64(o.stdoutBase64)||!validBase64(o.stderrBase64))throw Error("Invalid observed runtime output");
    return {id:c.id,input,status:"observed",output:{exitCode:o.exitCode,stdoutBase64:o.stdoutBase64,stderrBase64:o.stderrBase64}};
  });
  const io={schemaVersion:1,cases};ioParity(io,io); // validate IDs; unknown observations remain unresolved
  return {schemaVersion:1,scenarios:[{id:scenario,required:["io"],observations:{io}}],provenance:{executableSha256:p.executableSha256.toLowerCase(),source:"supplied runtime capture"}};
}
