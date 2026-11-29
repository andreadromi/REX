import {compare} from "./core.js";
import {ioParity} from "./io-parity.js";
import {pixels,motion,behavior} from "./intelligence.js";
export function verifyContract(reference,target){
  const modes=["snapshot","pixels","motion","behavior","io"];
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const obj=o=>o!==null&&typeof o==="object"&&!Array.isArray(o);
  const index=(doc,isReference)=>{
    if(!obj(doc)||doc.schemaVersion!==1||!Array.isArray(doc.scenarios)||doc.scenarios.length>1000||(isReference&&!doc.scenarios.length))throw TypeError("Invalid contract document");
    const result=new Map();
    for(const s of doc.scenarios){
      if(!obj(s)||typeof s.id!=="string"||!s.id.trim()||result.has(s.id)||!obj(s.observations))throw TypeError("Invalid or duplicate scenario");
      if(Object.keys(s.observations).some(k=>!modes.includes(k)))throw TypeError("Unknown observation modality");
      if(isReference&&(!Array.isArray(s.required)||!s.required.length||new Set(s.required).size!==s.required.length||s.required.some(k=>!modes.includes(k)||!own(s.observations,k))))throw TypeError("Reference requires explicit baseline observations");
      result.set(s.id,s);
    }
    return result;
  };
  const rgba=x=>{
    if(!obj(x)||!Number.isSafeInteger(x.width)||!Number.isSafeInteger(x.height)||x.width<=0||x.height<=0||x.width*x.height>1000000)throw TypeError("Invalid or oversized RGBA observation");
    const length=x.width*x.height*4;
    if(own(x,"rgbaBase64")){
      if(own(x,"rgba")||typeof x.rgbaBase64!=="string"||x.rgbaBase64.length!==4*Math.ceil(length/3))throw TypeError("Invalid RGBA encoding");
      const data=Buffer.from(x.rgbaBase64,"base64");
      if(data.length!==length||data.toString("base64")!==x.rgbaBase64)throw TypeError("Invalid RGBA encoding");
      return {width:x.width,height:x.height,data};
    }
    if(!Array.isArray(x.rgba)||x.rgba.length!==length||!x.rgba.every(v=>Number.isInteger(v)&&v>=0&&v<=255))throw TypeError("Invalid or oversized RGBA observation");
    return {width:x.width,height:x.height,data:Uint8Array.from(x.rgba)};
  };
  const evaluate=(k,a,b)=>{
    if(k==="io")return ioParity(a,b);
    if(k==="snapshot")return compare(a,b);
    if(k==="pixels")return pixels(rgba(a),rgba(b));
    if(k==="motion")return motion(a,b);
    if(k==="behavior")return behavior(a,b);
    throw TypeError("Unknown modality");
  };
  const a=index(reference,true),b=index(target,false),checks=[],tasks=[];
  for(const id of [...a.keys()].sort()){
    const baseline=a.get(id),candidate=b.get(id);
    for(const mode of [...baseline.required].sort()){
      const expected=baseline.observations[mode];
      const baselineReport=evaluate(mode,expected,expected);
      let status,report;
      if(!baselineReport.pass)status="unresolved_reference";
      else if(!candidate||!own(candidate.observations,mode))status="missing";
      else{report=evaluate(mode,expected,candidate.observations[mode]);status=report.pass?"pass":"fail";}
      checks.push({scenario:id,modality:mode,status,...(report?{report}:{})});
      if(status!=="pass")tasks.push({scenario:id,modality:mode,status,action:status==="missing"?"Collect the required target observation":status==="unresolved_reference"?"Resolve the reference observation before claiming parity":"Reconcile measured differences and recapture"});
    }
  }
  const unexpectedScenarios=[...b.keys()].filter(id=>!a.has(id)).sort();
  return {pass:checks.every(c=>c.status==="pass")&&unexpectedScenarios.length===0,scope:"explicit required scenarios and supplied observations only; capture authenticity is not independently verified",coverage:{required:checks.length,passed:checks.filter(c=>c.status==="pass").length,missing:checks.filter(c=>c.status==="missing").length},checks,unexpectedScenarios,tasks};
}
