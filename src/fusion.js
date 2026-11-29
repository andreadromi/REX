export function fuseEvidence(doc){
  const sha=v=>typeof v==="string"&&/^[a-f0-9]{64}$/i.test(v);
  const id=v=>typeof v==="string"&&v.length>0&&v.length<=256;
  if(!doc||doc.schemaVersion!==1||!sha(doc.artifactSha256)||!Array.isArray(doc.observations)||doc.observations.length>20000||!Array.isArray(doc.required)||!doc.required.length||doc.required.length>2000||!doc.required.every(id)||new Set(doc.required).size!==doc.required.length)throw TypeError("Invalid evidence fusion document");
  // Count serialized bytes incrementally, before assembling large nested values.
  let size=0;
  const charge=s=>{size+=Buffer.byteLength(s);if(size>16000000)throw RangeError("Evidence size exceeds limit");return s;};
  const canonical=(v,depth=0)=>{
    if(depth>20)throw RangeError("Evidence nesting exceeds limit");
    if(v===null||typeof v==="boolean"||typeof v==="number"&&Number.isFinite(v)||typeof v==="string"&&v.length<=4096)return charge(JSON.stringify(v));
    if(Array.isArray(v)&&v.length<=1000){
      charge("[]");const parts=[];
      for(let i=0;i<v.length;i++){if(!Object.hasOwn(v,i))throw TypeError("Invalid sparse evidence array");if(i)charge(",");parts.push(canonical(v[i],depth+1));}
      return "["+parts.join(",")+"]";
    }
    if(v&&typeof v==="object"&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)){
      const keys=Object.keys(v).sort();if(keys.length>1000||keys.some(k=>k.length>4096))throw TypeError("Invalid evidence object keys");
      charge("{}");const parts=[];
      for(const k of keys){if(parts.length)charge(",");parts.push(charge(JSON.stringify(k)+":")+canonical(v[k],depth+1));}
      return "{"+parts.join(",")+"}";
    }
    throw TypeError("Invalid evidence value");
  };
  const groups=new Map(),ids=new Set(),scope=doc.artifactSha256.toLowerCase();
  for(const o of doc.observations){
    if(!o||!id(o.id)||ids.has(o.id)||!id(o.claim)||!id(o.provider)||!id(o.source)||!sha(o.artifactSha256)||o.artifactSha256.toLowerCase()!==scope||!["observed","inferred","unknown"].includes(o.status))throw TypeError("Invalid or out-of-scope observation");
    if(o.status==="unknown"&&Object.hasOwn(o,"value"))throw TypeError("Unknown evidence cannot assert a value");
    const key=o.status==="unknown"?null:canonical(o.value);
    ids.add(o.id);if(!groups.has(o.claim))groups.set(o.claim,[]);groups.get(o.claim).push({...o,key});
  }
  const claims=[];
  for(const claim of [...new Set([...doc.required,...groups.keys()])].sort()){
    const items=groups.get(claim)??[],observed=new Map(),inferred=new Map();
    for(const o of items){
      if(o.status==="unknown")continue;
      const map=o.status==="observed"?observed:inferred;
      if(!map.has(o.key))map.set(o.key,{value:JSON.parse(o.key),providers:new Set(),sources:new Set()});
      const entry=map.get(o.key);entry.providers.add(o.provider);entry.sources.add(o.source);
    }
    const summarize=map=>[...map].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>({value:v.value,providers:[...v.providers].sort(),sources:[...v.sources].sort()}));
    const status=observed.size>1?"conflict":observed.size===1?"reported_observation":inferred.size>1?"inference_conflict":inferred.size===1?"inferred":"unknown";
    const disagreement=observed.size===1&&[...inferred.keys()].some(k=>!observed.has(k));
    claims.push({claim,required:doc.required.includes(claim),status,observed:summarize(observed),inferred:summarize(inferred),inferenceDisagrees:disagreement,unknownReports:items.filter(o=>o.status==="unknown").length});
  }
  const unresolved=claims.filter(c=>c.required&&(c.status!=="reported_observation"||c.inferenceDisagrees)).map(c=>({claim:c.claim,status:c.inferenceDisagrees?"inference_disagrees":c.status,action:c.status==="conflict"||c.inferenceDisagrees?"Collect independent measurements and reconcile conflict":"Acquire a measured observation"}));
  return {schemaVersion:1,artifactSha256:scope,required:doc.required.length,unresolved,claims,allRequiredReported:unresolved.length===0,scope:"caller-supplied provenance and values; agreement does not independently authenticate evidence or establish source independence"};
}
