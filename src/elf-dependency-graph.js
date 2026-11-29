import {inspectElfDependencies} from "./elf-dependencies.js";
const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const validHash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
const validName=x=>typeof x==="string"&&x.length>0&&x.length<=1024&&!/[\x00-\x1f\x7f]/.test(x);
export function elfDependencyGraph(reports,{root}={}){
  if(!Array.isArray(reports)||!reports.length||reports.length>128||!validId(root))throw Error("Invalid dependency inventory or root");
  const nodes=new Map(),names=new Map();
  for(const r of reports){
    if(!validId(r?.id)||nodes.has(r.id)||!validHash(r.artifactSha256)||r.provider!=="rex-elf-dependencies"||r.format!=="ELF"||![32,64].includes(r.bits)||!["little","big"].includes(r.byteOrder)||!["present","absent"].includes(r.dynamicTable)||!Array.isArray(r.needed)||r.needed.length>1000||!r.needed.every(validName)||!(r.soname===null||validName(r.soname))||r.dynamicTable==="absent"&&(r.needed.length||r.soname!==null))throw Error("Invalid ELF dependency report");
    nodes.set(r.id,r);
    if(r.soname!==null){const list=names.get(r.soname)??[];list.push(r.id);names.set(r.soname,list);}
  }
  if(!nodes.has(root))throw Error("Unknown dependency root");
  const visited=new Set([root]),queue=[root],edges=[],unknownTables=[];
  for(let i=0;i<queue.length;i++){
    const from=queue[i],r=nodes.get(from);
    if(r.dynamicTable==="absent")unknownTables.push(from);
    for(const name of [...new Set(r.needed)].sort()){
      const candidates=(names.get(name)??[]).filter(id=>{const n=nodes.get(id);return n.bits===r.bits&&n.byteOrder===r.byteOrder;}).sort();
      if(candidates.length===1){const to=candidates[0];edges.push({from,name,status:"candidate",to});if(!visited.has(to)){visited.add(to);queue.push(to);}}
      else edges.push({from,name,status:candidates.length?"ambiguous":"missing",candidates});
    }
  }
  const unresolved=edges.filter(e=>e.status!=="candidate");
  return {schemaVersion:1,root,nodes:[...visited].sort().map(id=>{const r=nodes.get(id);return {id,artifactSha256:r.artifactSha256,soname:r.soname,dynamicTable:r.dynamicTable};}),edges,unknownTables:unknownTables.sort(),unused:[...nodes.keys()].filter(id=>!visited.has(id)).sort(),coverage:{reachable:visited.size,declared:edges.length,candidates:edges.length-unresolved.length,unresolved:unresolved.length,allDeclaredCandidatesFound:unresolved.length===0&&unknownTables.length===0},scope:"SONAME candidates within supplied inventory and matching bit width/byte order only; no ABI, machine, loader search path, symbol version, runtime or actual resolution guarantee"};
}
export async function inspectElfDependencyGraph(spec){
  if(spec?.schemaVersion!==1||spec.approved!==true||!validId(spec.root)||!Array.isArray(spec.artifacts)||!spec.artifacts.length||spec.artifacts.length>128)throw Error("Explicit approved dependency inventory required");
  const seen=new Set();
  for(const a of spec.artifacts){if(!validId(a?.id)||seen.has(a.id)||typeof a.path!=="string"||!a.path||!validHash(a.sha256))throw Error("Invalid approved artifact");seen.add(a.id);}
  if(!seen.has(spec.root))throw Error("Unknown dependency root");
  const reports=[];
  for(const a of spec.artifacts){const r=await inspectElfDependencies(a.path);if(r.artifactSha256!==a.sha256)throw Error("Artifact digest mismatch: "+a.id);reports.push({...r,id:a.id});}
  return elfDependencyGraph(reports,{root:spec.root});
}
