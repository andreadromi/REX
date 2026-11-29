// Localize measured pixel discrepancies; overlap is not proof of root cause.
export function visualDiagnostics(reference,target,report,{limit=10}={}){
  if(!Number.isInteger(limit)||limit<1||limit>50)throw Error("Invalid diagnostic limit");
  if(!report||typeof report.pass!=="boolean")throw Error("Invalid pixel report");
  if(report.reason==="dimension_mismatch")return {reason:"dimension_mismatch",reference:report.reference,target:report.target,regions:[],scope:"reconcile dimensions before localizing pixels"};
  if(!Array.isArray(report.regions))throw Error("Invalid measured regions");
  const r=reference?.states,t=target?.states;
  if(reference?.unit!=="css-px"||target?.unit!=="css-px"||!Array.isArray(r)||!Array.isArray(t)||r.length!==1||t.length!==1||r[0].id!==t[0].id||r[0].viewport?.width!==t[0].viewport?.width||r[0].viewport?.height!==t[0].viewport?.height)return {reason:"unmapped_coordinates",regions:report.regions.slice(0,limit),scope:"pixel regions not mapped to element geometry; compatible single CSS-pixel snapshots required"};
  const width=r[0].viewport.width,height=r[0].viewport.height;
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height!==report.totalPixels)return {reason:"unmapped_coordinates",regions:report.regions.slice(0,limit),scope:"snapshot dimensions do not match pixel area"};
  const overlap=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  const candidates=[];
  for(const [side,state] of [["reference",r[0]],["target",t[0]]]){
    if(!Array.isArray(state.elements)||state.elements.length>2000)throw Error("Invalid or oversized diagnostic element list");
    for(const e of state.elements){if(typeof e?.id!=="string"||e.id.length>256||!e.bounds||!["x","y","width","height"].every(k=>Number.isFinite(e.bounds[k]))||e.bounds.width<0||e.bounds.height<0)throw Error("Invalid diagnostic bounds");if(e.bounds.width&&e.bounds.height)candidates.push({side,id:e.id,bounds:e.bounds});}
  }
  const regions=report.regions.slice(0,limit).map(region=>{
    if(!region||!["x","y","width","height","changed"].every(k=>Number.isSafeInteger(region[k]))||region.x<0||region.y<0||region.width<1||region.height<1||region.x+region.width>width||region.y+region.height>height||region.changed<1||region.changed>region.width*region.height)throw Error("Invalid diagnostic region");
    const hits=candidates.map(e=>({side:e.side,id:e.id,overlapPixels:overlap(e.bounds,region)})).filter(e=>e.overlapPixels>0).sort((a,b)=>b.overlapPixels-a.overlapPixels||(a.id<b.id?-1:a.id>b.id?1:0)||(a.side<b.side?-1:a.side>b.side?1:0));
    return {...region,candidates:hits.slice(0,8),unmapped:hits.length===0};
  });
  return {reason:"measured_region_overlap",changedRatio:report.changedRatio,regions,scope:"spatial overlap is a localization hint, not a causal diagnosis"};
}
