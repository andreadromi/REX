import {architecture} from "./architecture.js";

// Validate the specific Ghidra export contract before giving an agent a bounded view.
export function ghidraQuery(report,{expectedSha256,focus,limit=25}={}){
  const sha=x=>typeof x==="string"&&/^[a-f0-9]{64}$/i.test(x);
  if(!report||report.producer!=="Ghidra RexExport"||report.schemaVersion!==1||
     typeof report.truncated!=="boolean"||!report.program||!sha(report.program.sha256)||
     !["name","language","format"].every(k=>typeof report.program[k]==="string"&&report.program[k].length>0&&report.program[k].length<=1024))
    throw TypeError("Invalid Ghidra export metadata");
  if(expectedSha256!==undefined&&(!sha(expectedSha256)||expectedSha256.toLowerCase()!==report.program.sha256.toLowerCase()))
    throw Error("Artifact SHA-256 does not match the export");
  if(!Number.isInteger(limit)||limit<1||limit>100)throw RangeError("Limit must be 1-100");
  if(focus!==undefined&&(typeof focus!=="string"||!focus.length||focus.length>1024))throw TypeError("Invalid focus");
  const graph=architecture(report);
  if(report.functions.some(f=>f.id.length>1024||f.name.length>1024||typeof f.external!=="boolean"))throw TypeError("Invalid function metadata");
  const selected=focus===undefined?null:graph.functions.find(f=>f.id===focus);
  if(focus!==undefined&&!selected)throw Error("Function ID not in export");
  const map=new Map(graph.functions.map(f=>[f.id,f]));
  const neighbor=(direction)=>{
    if(!selected)return null;
    const ids=graph.calls.filter(c=>direction==="in"?c.to===focus:c.from===focus).map(c=>direction==="in"?c.from:c.to);
    return {total:ids.length,items:ids.slice(0,limit).map(id=>map.get(id))};
  };
  return {schemaVersion:1,provider:"ghidra",program:{name:report.program.name,language:report.program.language,format:report.program.format,sha256:report.program.sha256.toLowerCase()},
    identity:expectedSha256===undefined?"reported_only":"matches_expected_digest",truncated:graph.truncated,
    coverage:{functions:graph.functionCount,calls:graph.edgeCount,externalFunctions:graph.externalCount,complete:false},
    functions:graph.functions.slice(0,limit),focus:selected,callers:neighbor("in"),callees:neighbor("out"),
    scope:"Static relationships reported by Ghidra; no guarantee of full coverage, source recovery or capture authenticity"};
}
