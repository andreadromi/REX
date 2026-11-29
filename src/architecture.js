export function architecture(report){
  if(!report||report.schemaVersion!==1||typeof report.producer!=="string"||!report.producer.trim()||report.producer.length>1024||report.truncated!==undefined&&typeof report.truncated!=="boolean"||!Array.isArray(report.functions)||report.functions.length>50000||!Array.isArray(report.calls)||report.calls.length>250000)throw TypeError("Invalid or oversized architecture report");
  const nodes=new Map();
  for(const f of report.functions){if(!f||typeof f.id!=="string"||!f.id.trim()||f.id.length>1024||nodes.has(f.id)||typeof f.name!=="string"||f.name.length>1024||f.external!==undefined&&typeof f.external!=="boolean")throw TypeError("Invalid function identity");nodes.set(f.id,{id:f.id,name:f.name,external:f.external===true,inbound:0,outbound:0});}
  const seen=new Set(),edges=[];
  for(const c of report.calls){if(!c||!nodes.has(c.from)||!nodes.has(c.to))throw TypeError("Call endpoint not in function inventory");const key=JSON.stringify([c.from,c.to]);if(seen.has(key))continue;seen.add(key);edges.push({from:c.from,to:c.to});nodes.get(c.from).outbound++;nodes.get(c.to).inbound++;}
  const entries=[...nodes.values()].sort((a,b)=>b.inbound-a.inbound||b.outbound-a.outbound||(a.id<b.id?-1:a.id>b.id?1:0));
  return {producer:report.producer,scope:"imported static call relationships only; indirect calls, runtime behavior and recovered semantics may be incomplete",truncated:report.truncated===true,functionCount:nodes.size,edgeCount:edges.length,externalCount:entries.filter(x=>x.external).length,functions:entries,calls:edges.sort((a,b)=>a.from<b.from?-1:a.from>b.from?1:a.to<b.to?-1:a.to>b.to?1:0)};
}
