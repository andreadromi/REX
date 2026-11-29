export function pixels(a,b,{channelTolerance=12,maxChangedRatio=0.005,tileSize=32}={}){
  const image=x=>x&&Number.isSafeInteger(x.width)&&Number.isSafeInteger(x.height)&&x.width>0&&x.height>0&&x.width*x.height<=16000000&&x.data instanceof Uint8Array&&x.data.length===x.width*x.height*4;
  if(!image(a)||!image(b))throw TypeError("Invalid or oversized RGBA image");
  if(!Number.isInteger(channelTolerance)||channelTolerance<0||channelTolerance>255||!Number.isFinite(maxChangedRatio)||maxChangedRatio<0||maxChangedRatio>1||!Number.isInteger(tileSize)||tileSize<8||tileSize>512)throw TypeError("Invalid pixel tolerances");
  if(a.width!==b.width||a.height!==b.height)return {pass:false,reason:"dimension_mismatch",reference:[a.width,a.height],target:[b.width,b.height]};
  let changed=0,sum=0;const tiles=new Map();
  for(let i=0;i<a.width*a.height;i++){
    let d=0;for(let c=0;c<4;c++){const diff=Math.abs(a.data[i*4+c]-b.data[i*4+c]);d=Math.max(d,diff);sum+=diff;}
    if(d>channelTolerance){changed++;const x=Math.floor((i%a.width)/tileSize)*tileSize,y=Math.floor(Math.floor(i/a.width)/tileSize)*tileSize,k=x+","+y;tiles.set(k,{x,y,width:Math.min(tileSize,a.width-x),height:Math.min(tileSize,a.height-y),changed:(tiles.get(k)?.changed??0)+1});}
  }
  const ratio=changed/(a.width*a.height);
  return {pass:ratio<=maxChangedRatio,changedPixels:changed,totalPixels:a.width*a.height,changedRatio:ratio,meanChannelDifference:sum/(a.width*a.height*4),tolerances:{channelTolerance,maxChangedRatio},regions:[...tiles.values()].sort((x,y)=>y.changed-x.changed||x.y-y.y||x.x-y.x).slice(0,100)};
}

export function motion(reference,target,{durationToleranceMs=24,valueTolerance=0.5}={}){
  const valid=t=>Array.isArray(t)&&t.length>=2&&t.length<=10000&&t.every((p,i)=>p&&Number.isFinite(p.t)&&Number.isFinite(p.value)&&(i?p.t>t[i-1].t:p.t===0));
  if(!valid(reference)||!valid(target)||![durationToleranceMs,valueTolerance].every(x=>Number.isFinite(x)&&x>=0))throw TypeError("Invalid motion trace or tolerances");
  const rd=reference.at(-1).t,td=target.at(-1).t;
  const interpolate=(trace,t)=>{let lo=0,hi=trace.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(trace[m].t<=t)lo=m;else hi=m;}let a=trace[lo],b=trace[hi];const f=Math.max(0,Math.min(1,(t-a.t)/(b.t-a.t)));return a.value*(1-f)+b.value*f;};
  const samples=[...new Set([0,1,...reference.map(x=>x.t/rd),...target.map(x=>x.t/td)])].sort((a,b)=>a-b);
  const diffs=samples.map(p=>Math.abs(interpolate(reference,p*rd)-interpolate(target,p*td)));
  let max=0;for(const d of diffs){if(!Number.isFinite(d))throw RangeError("Motion difference exceeds numeric range");max=Math.max(max,d);}
  const rms=max===0?0:max*Math.sqrt(diffs.reduce((sum,d)=>sum+(d/max)**2,0)/samples.length);
  return {pass:Math.abs(rd-td)<=durationToleranceMs&&max<=valueTolerance,referenceDurationMs:rd,targetDurationMs:td,maxValueDifference:max,rmsValueDifference:rms,sampleCount:samples.length,tolerances:{durationToleranceMs,valueTolerance},scope:"piecewise-linear comparison of supplied measured scalar traces"};
}

export function behavior(reference,target){
  const index=(items)=>{if(!Array.isArray(items)||!items.length)throw TypeError("Provide nonempty behavior observations");const m=new Map();for(const i of items){if(!i||typeof i.id!=="string"||!i.id||m.has(i.id)||typeof i.from!=="string"||typeof i.action!=="string"||typeof i.to!=="string"||!["observed","unknown"].includes(i.status))throw TypeError("Invalid or duplicate observation");m.set(i.id,i);}return m;};
  const a=index(reference),b=index(target),issues=[];let verified=0;
  for(const id of [...new Set([...a.keys(),...b.keys()])].sort()){
    const x=a.get(id),y=b.get(id);if(!x||!y){issues.push({id,kind:x?"missing":"unexpected"});continue;}
    if(x.status!=="observed"||y.status!=="observed"){issues.push({id,kind:"unknown"});continue;}
    const fields=["from","action","to"].filter(k=>x[k]!==y[k]);if(fields.length)issues.push({id,kind:"transition_mismatch",fields,expected:x,actual:y});else verified++;
  }
  return {pass:issues.length===0,verified,required:a.size,issues,scope:"observed transitions only"};
}

export function decide(history,{maxIterations=12,stallLimit=3}={}){
  if(!Array.isArray(history)||!history.length||!Number.isInteger(maxIterations)||maxIterations<1||!Number.isInteger(stallLimit)||stallLimit<1)throw TypeError("Invalid director inputs");
  if(!history.every(h=>h&&Number.isInteger(h.remaining)&&h.remaining>=0&&typeof h.evidenceComplete==="boolean"&&typeof h.pass==="boolean"&&(!h.pass||h.remaining===0)))throw TypeError("Invalid iteration record");
  const last=history.at(-1);
  if(last.pass&&last.evidenceComplete)return {action:"complete",reason:"Approved observed scope passed"};
  if(history.length>=maxIterations)return {action:"stop",reason:"Iteration budget exhausted"};
  let stalls=0;for(let i=history.length-1;i>0&&history[i].remaining>=history[i-1].remaining;i--)stalls++;
  if(stalls>=stallLimit)return {action:"stop",reason:"No measured improvement; investigate before retrying"};
  return {action:last.evidenceComplete?"correct":"collect_evidence",reason:last.evidenceComplete?"Measured differences remain":"Required evidence missing"};
}

export function binaryHeader(data){
  if(!(data instanceof Uint8Array)||data.length<4)throw TypeError("Provide at least four bytes");
  const v=new DataView(data.buffer,data.byteOffset,data.byteLength),magic=v.getUint32(0,false);
  if(magic===0x7f454c46){if(data.length<20)throw TypeError("Truncated ELF header");if(![1,2].includes(data[4])||![1,2].includes(data[5]))throw TypeError("Invalid ELF class or byte order");return {format:"ELF",bits:data[4]===1?32:64,endian:data[5]===1?"little":"big",machine:v.getUint16(18,data[5]===1)};}
  const mach=new Map([[0xfeedface,[32,false]],[0xcefaedfe,[32,true]],[0xfeedfacf,[64,false]],[0xcffaedfe,[64,true]]]);
  if(mach.has(magic)){if(data.length<12)throw TypeError("Truncated Mach-O header");let [bits,little]=mach.get(magic);return {format:"Mach-O",bits,endian:little?"little":"big",cpuType:v.getUint32(4,little),cpuSubtype:v.getUint32(8,little)};}
  if([0xcafebabe,0xbebafeca,0xcafebabf,0xbfbafeca].includes(magic)){if(data.length<8)throw TypeError("Truncated universal header");const little=[0xbebafeca,0xbfbafeca].includes(magic),count=v.getUint32(4,little);return {format:"Mach-O universal candidate (magic overlaps Java class)",architectureCount:count,endian:little?"little":"big"};}
  if(data[0]===0x4d&&data[1]===0x5a){if(data.length<64)throw TypeError("Truncated DOS header");const offset=v.getUint32(60,true);if(offset+6>data.length)return {format:"MZ",note:"PE header outside supplied bytes"};if(v.getUint32(offset,false)===0x50450000)return {format:"PE",machine:v.getUint16(offset+4,true)};return {format:"MZ",note:"PE signature not confirmed"};}
  return {format:"unknown"};
}

export function evidence(items){
  if(!Array.isArray(items)||items.length>50000)throw TypeError("Evidence must be an array with at most 50000 records");
  const ids=new Set(),out=[];
  for(const x of items){if(!x||typeof x.id!=="string"||!x.id||ids.has(x.id)||typeof x.claim!=="string"||!x.claim||!["observed","inferred","unknown"].includes(x.status)||!Array.isArray(x.sources)||!x.sources.every(s=>typeof s==="string"&&s.length>0)||!Array.isArray(x.dependsOn??[])||!(x.dependsOn??[]).every(s=>typeof s==="string"))throw TypeError("Invalid evidence record");if(x.status==="observed"&&!x.sources.length)throw TypeError("Observed claims require a source");ids.add(x.id);out.push({id:x.id,claim:x.claim,status:x.status,sources:[...new Set(x.sources)].sort(),dependsOn:[...new Set(x.dependsOn??[])].sort()});}
  const pending=new Map(out.map(x=>[x.id,x.dependsOn.length])),dependents=new Map(out.map(x=>[x.id,[]]));
  let edges=0;
  for(const x of out)for(const d of x.dependsOn){
    if(!ids.has(d)||d===x.id)throw TypeError("Invalid evidence dependency");
    if(++edges>250000)throw RangeError("Evidence dependency limit exceeded");
    dependents.get(d).push(x.id);
  }
  const queue=out.filter(x=>pending.get(x.id)===0).map(x=>x.id);
  for(let i=0;i<queue.length;i++)for(const id of dependents.get(queue[i])){
    const n=pending.get(id)-1;pending.set(id,n);if(n===0)queue.push(id);
  }
  if(queue.length!==out.length)throw TypeError("Cyclic evidence dependency");
  const byId=new Map(out.map(x=>[x.id,x])),unresolved=new Set();
  for(const id of queue){const x=byId.get(id);if(x.status!=="observed"||x.dependsOn.some(d=>unresolved.has(d)))unresolved.add(id);}
  return {records:out.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),unresolved:[...unresolved].sort(),scope:"caller-supplied provenance; unresolved dependencies propagate; not independent proof"};
}
