export function designProfile(snapshot){
  if(!snapshot||snapshot.schemaVersion!==1||!["pt","css-px","device-px"].includes(snapshot.unit)||!Array.isArray(snapshot.states)||!snapshot.states.length||snapshot.states.length>1000)throw TypeError("Invalid design snapshot");
  const allowed=new Set(["color","backgroundColor","fill","stroke","fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","borderRadius","cornerRadius","borderWidth","borderColor","boxShadow","opacity","padding","paddingTop","paddingRight","paddingBottom","paddingLeft","gap","display","alignItems","justifyContent","material","blur","backdropFilter"]);
  const properties=new Map(),roles=new Map(),ids=new Set();let elements=0,measurements=0;
  const lex=(a,b)=>a<b?-1:a>b?1:0;
  const record=(map,key,value)=>{if(!map.has(key))map.set(key,new Map());const bucket=map.get(key),token=JSON.stringify(value);bucket.set(token,{value,count:(bucket.get(token)?.count??0)+1});};
  for(const state of snapshot.states){
    if(!state||typeof state.id!=="string"||!state.id||ids.has(state.id)||!Array.isArray(state.elements)||!state.elements.length)throw TypeError("Invalid design state");
    ids.add(state.id);const elementIds=new Set();
    for(const e of state.elements){
      if(!e||typeof e.id!=="string"||!e.id||elementIds.has(e.id)||typeof e.role!=="string"||!e.role||!e.style||typeof e.style!=="object"||Array.isArray(e.style))throw TypeError("Invalid design element");
      if(++elements>50000)throw RangeError("Design element limit exceeded");
      elementIds.add(e.id);if(!roles.has(e.role))roles.set(e.role,{count:0,properties:new Map()});const r=roles.get(e.role);r.count++;let measured=false;
      for(const [p,v] of Object.entries(e.style)){
        if(!allowed.has(p))continue;
        if(!(typeof v==="string"&&v.length<=2048||typeof v==="number"&&Number.isFinite(v)))throw TypeError("Invalid measured design token");
        record(properties,p,v);record(r.properties,p,v);measurements++;measured=true;
      }
      if(!measured)r.unmeasured=(r.unmeasured??0)+1;
    }
  }
  const summarize=(map)=>[...map].sort(([a],[b])=>lex(a,b)).map(([property,bucket])=>({property,observations:[...bucket.values()].reduce((n,x)=>n+x.count,0),tokens:[...bucket.values()].sort((a,b)=>b.count-a.count||lex(JSON.stringify(a.value),JSON.stringify(b.value)))}));
  return {schemaVersion:1,unit:snapshot.unit,elements,measurements,properties:summarize(properties),roles:[...roles].sort(([a],[b])=>lex(a,b)).map(([role,r])=>({role,elements:r.count,unmeasured:r.unmeasured??0,properties:summarize(r.properties)})),scope:"distribution of supplied measured design properties; unobserved styles, rendering and artistic quality are not inferred"};
}

export function designDiff(reference,target,{limit=30}={}){
  if(!Number.isInteger(limit)||limit<1||limit>100)throw RangeError("Invalid design task limit");
  const a=designProfile(reference),b=designProfile(target);
  if(a.unit!==b.unit)throw TypeError("Design snapshot units must match");
  const rows=p=>new Map(p.roles.flatMap(r=>r.properties.map(x=>[JSON.stringify([r.role,x.property]),{role:r.role,...x}])));
  const x=rows(a),y=rows(b),differences=[];
  for(const k of [...new Set([...x.keys(),...y.keys()])].sort()){
    const expected=x.get(k),actual=y.get(k);
    const tokens=p=>new Map((p?.tokens??[]).map(t=>[JSON.stringify(t.value),t]));
    const aa=tokens(expected),bb=tokens(actual);
    for(const v of [...new Set([...aa.keys(),...bb.keys()])].sort()){
      const n=aa.get(v)?.count??0,m=bb.get(v)?.count??0;
      if(n!==m)differences.push({role:(expected??actual).role,property:(expected??actual).property,value:(aa.get(v)??bb.get(v)).value,referenceCount:n,targetCount:m,status:!actual?"missing_measurement":!expected?"unexpected_measurement":n===0?"unexpected_token":m===0?"missing_token":"frequency_changed"});
    }
  }
  const roleA=new Map(a.roles.map(r=>[r.role,r])),roleB=new Map(b.roles.map(r=>[r.role,r]));
  for(const role of [...new Set([...roleA.keys(),...roleB.keys()])].sort()){
    const expected=roleA.get(role),actual=roleB.get(role),n=expected?.elements??0,m=actual?.elements??0;
    if(n!==m)differences.push({role,property:"elementCount",referenceCount:n,targetCount:m,status:"role_count_changed"});
  }
  const unmeasured={reference:a.roles.reduce((n,r)=>n+r.unmeasured,0),target:b.roles.reduce((n,r)=>n+r.unmeasured,0)};
  const pass=a.measurements>0&&b.measurements>0&&unmeasured.reference===0&&unmeasured.target===0&&differences.length===0;
  return {pass,unmeasured,referenceMeasurements:a.measurements,targetMeasurements:b.measurements,remaining:differences.length,differences:differences.slice(0,limit),scope:"exact measured token distributions and element counts by role; elements without measurements prevent passing; use Fidelity Core and pixel checks for element alignment and rendering"};
}
