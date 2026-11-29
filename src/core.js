// Deterministic snapshot comparison. No network or process execution.
export function compare(reference, target, options = {}) {
  const fail = (message) => { throw new TypeError(message); };
  const obj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const own = (v,k) => Object.prototype.hasOwnProperty.call(v,k);
  const finite = (v) => typeof v === "number" && Number.isFinite(v);
  const atom = (v) => typeof v === "string" || typeof v === "boolean" || finite(v);
  const sorted = (xs) => [...xs].sort((a,b)=>a<b?-1:a>b?1:0);
  const geometryTolerance = options.geometryTolerance ?? 0.5;
  const numericStyleTolerance = options.numericStyleTolerance ?? 0.01;
  for (const [k,v] of Object.entries({geometryTolerance,numericStyleTolerance})) {
    if (!finite(v) || v < 0) fail(k+" must be finite and nonnegative");
  }
  const indexed = (items, where) => {
    if (!Array.isArray(items) || !items.length) fail(where+" must be a nonempty array");
    const map = new Map();
    for (const item of items) {
      if (!obj(item) || typeof item.id !== "string" || !item.id.trim() || map.has(item.id)) fail(where+" contains invalid or duplicate IDs");
      map.set(item.id,item);
    }
    return map;
  };
  const validate = (snap,label) => {
    if (!obj(snap) || snap.schemaVersion !== 1 || !["css-px","pt","device-px"].includes(snap.unit)) fail(label+" requires schemaVersion 1 and unit css-px, device-px or pt");
    const states = indexed(snap.states,label+".states");
    for (const [id,s] of states) {
      const p=label+".states."+id;
      if (!obj(s.viewport) || !["width","height"].every(k=>finite(s.viewport[k]) && s.viewport[k]>0)) fail(p+" invalid viewport");
      for (const [eid,e] of indexed(s.elements,p+".elements")) {
        const q=p+".elements."+eid;
        if (typeof e.role !== "string" || !e.role.trim() || !obj(e.bounds) ||
            !["x","y","width","height"].every(k=>finite(e.bounds[k])) || e.bounds.width<0 || e.bounds.height<0) fail(q+" invalid role or bounds");
        if (!obj(e.style) || !Object.values(e.style).every(atom)) fail(q+" style must be an object of scalar values");
        if (own(e,"text") && typeof e.text !== "string") fail(q+" text must be a string");
      }
      if (own(s,"checks") && (!obj(s.checks)||!Object.values(s.checks).every(atom))) fail(p+" checks must contain scalar observations");
    }
    return states;
  };
  const a=validate(reference,"reference"), b=validate(target,"target");
  if(reference.unit!==target.unit) fail("Snapshot units must match");
  const differences=[];
  const add=(kind,state,element,field,expected,actual,priority)=>{
    differences.push({kind,state,element,field,expected:expected??null,actual:actual??null,priority});
  };
  const compareMap=(x,y,kind,state,element,priority,tolerance)=>{
    for (const key of sorted(new Set([...Object.keys(x),...Object.keys(y)]))) {
      const left=own(x,key), right=own(y,key);
      if(!left||!right) add(kind,state,element,key,left?x[key]:null,right?y[key]:null,priority);
      else if(finite(x[key])&&finite(y[key]) ? Math.abs(x[key]-y[key])>tolerance : x[key]!==y[key])
        add(kind,state,element,key,x[key],y[key],priority);
    }
  };
  let matchedStates=0, matchedElements=0, referenceElements=0, referenceChecks=0, comparedChecks=0, referenceStyleFields=0, comparedStyleFields=0;
  for(const s of a.values()) {
    referenceElements+=s.elements.length;
    referenceChecks+=Object.keys(s.checks??{}).length;
    referenceStyleFields+=s.elements.reduce((n,e)=>n+Object.keys(e.style).length,0);
  }
  for(const sid of sorted(new Set([...a.keys(),...b.keys()]))) {
    const x=a.get(sid),y=b.get(sid);
    if(!x||!y){add(x?"missing_state":"unexpected_state",sid,null,"state",x?sid:null,y?sid:null,0);continue;}
    matchedStates++;
    compareMap({width:x.viewport.width,height:x.viewport.height},{width:y.viewport.width,height:y.viewport.height},"viewport",sid,null,1,0);
    const ex=indexed(x.elements,"reference elements"), ey=indexed(y.elements,"target elements");
    for(const eid of sorted(new Set([...ex.keys(),...ey.keys()]))) {
      const p=ex.get(eid),q=ey.get(eid);
      if(!p||!q){add(p?"missing_element":"unexpected_element",sid,eid,"element",p?eid:null,q?eid:null,2);continue;}
      matchedElements++;
      compareMap({role:p.role,...(own(p,"text")?{text:p.text}:{})},{role:q.role,...(own(q,"text")?{text:q.text}:{})},"semantic",sid,eid,3,0);
      compareMap(Object.fromEntries(["x","y","width","height"].map(k=>[k,p.bounds[k]])),Object.fromEntries(["x","y","width","height"].map(k=>[k,q.bounds[k]])),"geometry",sid,eid,4,geometryTolerance);
      compareMap(p.style,q.style,"style",sid,eid,5,numericStyleTolerance);
      comparedStyleFields+=Object.keys(p.style).filter(k=>own(q.style,k)).length;
    }
    compareMap(x.checks??{},y.checks??{},"behavior",sid,null,3,0);
    comparedChecks+=Object.keys(x.checks??{}).filter(k=>own(y.checks??{},k)).length;
  }
  differences.sort((x,y)=>x.priority-y.priority || (x.state<y.state?-1:x.state>y.state?1:0) || ((x.element??"")<(y.element??"")?-1:(x.element??"")>(y.element??"")?1:0) || (x.field<y.field?-1:x.field>y.field?1:0) || (x.kind<y.kind?-1:x.kind>y.kind?1:0));
  return {schemaVersion:1,pass:differences.length===0,scope:"supplied snapshots only; not proof of full application equivalence",unit:reference.unit,tolerances:{geometryTolerance,numericStyleTolerance},coverage:{referenceStates:a.size,matchedStates,referenceElements,matchedElements,referenceStyleFields,comparedStyleFields,referenceChecks,comparedChecks},differences};
}

export function direct(report, limit=10) {
  if(!Number.isInteger(limit)||limit<1||limit>1000) throw new TypeError("limit must be an integer from 1 to 1000");
  if(!report||!Array.isArray(report.differences)||typeof report.pass!=="boolean") throw new TypeError("invalid report");
  return {pass:report.pass,remaining:report.differences.length,scope:report.scope,tasks:report.differences.slice(0,limit).map((d)=>({priority:d.priority,state:d.state,element:d.element,field:d.field,kind:d.kind,expected:d.expected,actual:d.actual,action:d.kind.startsWith("missing_")?"Capture or implement the missing item, then remeasure":d.kind.startsWith("unexpected_")?"Investigate unexpected item; reconcile with the approved baseline":`Measure and reconcile ${d.field}, then recapture the state`}))};
}
