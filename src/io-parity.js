export function ioParity(reference,target){
  const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
  const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
  const canonical=(v,depth=0)=>{
    if(depth>40)throw RangeError("Fixture nesting exceeds limit");
    if(v===null||typeof v==="string"||typeof v==="boolean"||(typeof v==="number"&&Number.isFinite(v)))return JSON.stringify(v);
    if(Array.isArray(v))return "["+v.map(x=>canonical(x,depth+1)).join(",")+"]";
    if(obj(v))return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k],depth+1)).join(",")+"}";
    throw TypeError("Fixture values must be finite JSON");
  };
  const index=(doc,baseline)=>{
    if(!obj(doc)||doc.schemaVersion!==1||!Array.isArray(doc.cases)||doc.cases.length>1000||(baseline&&!doc.cases.length))throw TypeError("Invalid IO fixture");
    const out=new Map();
    for(const c of doc.cases){
      if(!obj(c)||typeof c.id!=="string"||!c.id.trim()||out.has(c.id)||!own(c,"input")||!["observed","unknown"].includes(c.status))throw TypeError("Invalid fixture case");
      canonical(c.input);
      if(c.status==="observed"&&!own(c,"output"))throw TypeError("Observed case requires output");
      if(own(c,"output"))canonical(c.output);
      out.set(c.id,c);
    }
    return out;
  };
  const a=index(reference,true),b=index(target,false),checks=[];
  for(const id of [...new Set([...a.keys(),...b.keys()])].sort()){
    const x=a.get(id),y=b.get(id);
    let status;
    if(!x)status="unexpected";
    else if(x.status!=="observed")status="unresolved_reference";
    else if(!y)status="missing";
    else if(canonical(x.input)!==canonical(y.input))status="input_mismatch";
    else if(y.status!=="observed")status="unknown";
    else status=canonical(x.output)===canonical(y.output)?"pass":"output_mismatch";
    checks.push({id,status});
  }
  return {pass:checks.every(c=>c.status==="pass"),required:a.size,verified:checks.filter(c=>c.status==="pass").length,checks,scope:"supplied observed fixtures only; no execution or independent authentication"};
}
