// Bounded exploration of an explicitly approved local test fixture.
export async function exploreWeb(spec,{chromium: suppliedChromium,executablePath,captureState}={}) {
  const url=new URL(spec.url);
  if(url.protocol!=="http:"||url.hostname!=="127.0.0.1"||url.username||url.password||url.hash)throw Error("Use an authorized 127.0.0.1 HTTP fixture");
  const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
  if(!Array.isArray(spec.actions)||!spec.actions.length||spec.actions.length>20||!Array.isArray(spec.probes)||!spec.probes.length||spec.probes.length>30)throw Error("Require bounded approved actions and state probes");
  for(const list of [spec.actions,spec.probes]){
    const ids=new Set();for(const x of list){if(!x||!validId(x.id)||ids.has(x.id)||typeof x.selector!=="string"||!x.selector.length||x.selector.length>500)throw Error("Invalid or duplicate selector identity");ids.add(x.id);}
  }
  if(spec.actions.some(a=>a.approved!==true))throw Error("All actions must be explicitly approved");
  const maxAttempts=spec.maxAttempts??24,maxDepth=spec.maxDepth??4;
  if(!Number.isInteger(maxAttempts)||maxAttempts<1||maxAttempts>100||!Number.isInteger(maxDepth)||maxDepth<1||maxDepth>8)throw Error("Invalid exploration limits");
  const chromium=suppliedChromium??(await import("playwright")).chromium;
  const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  try{
    const observe=async(path)=>{
      const context=await browser.newContext({serviceWorkers:"block",viewport:{width:1280,height:800},acceptDownloads:false});
      try{
        await context.route("**/*",route=>{const r=route.request();try{return new URL(r.url()).origin===url.origin&&["GET","HEAD"].includes(r.method())?route.continue():route.abort();}catch{return route.abort();}});
        if(typeof context.routeWebSocket!=="function")throw Error("Playwright 1.48+ required for WebSocket blocking");
        await context.routeWebSocket(/.*/,ws=>ws.close());
        const page=await context.newPage();page.on("dialog",d=>d.dismiss().catch(()=>{}));
        await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:10000});
        const capture=async()=>{
          if(new URL(page.url()).origin!==url.origin)throw Error("Unexpected navigation");
          const visibility={};for(const p of spec.probes){const l=page.locator(p.selector);const n=await l.count();if(n>1)throw Error("Ambiguous probe: "+p.id);visibility[p.id]=n===1&&await l.isVisible();}
          const available=[];for(const a of spec.actions){const l=page.locator(a.selector);const n=await l.count();if(n>1)throw Error("Ambiguous action: "+a.id);if(n===1&&await l.isVisible()&&await l.isEnabled())available.push(a.id);}
          return {visibility,available:available.sort()};
        };
        const fingerprint=x=>JSON.stringify(x);
        for(const step of path){
          const current=await capture();if(fingerprint(current)!==step.from)throw Error("Replay state diverged");
          if(!current.available.includes(step.action))throw Error("Action not available during replay");
          const a=spec.actions.find(a=>a.id===step.action);await page.locator(a.selector).click({timeout:2000});
        }
        const state=await capture();
        if(!captureState)return {state};
        const measurement=await captureState(page,state);
        if(fingerprint(await capture())!==fingerprint(state))throw Error("State changed during measurement");
        return {state,measurement};
      }finally{await context.close();}
    };
    const identity=x=>JSON.stringify(x),first=await observe([]),start=identity(first.state),nodes=new Map([[start,{id:"s0",...first.state,path:[]}]]),queue=[start],transitions=[];
    const measurements=new Map(captureState?[[start,first.measurement]]:[]);let measurementConflict=false;
    let attempts=0,budgetHit=false;
    for(let i=0;i<queue.length;i++){
      const key=queue[i],s=nodes.get(key);
      for(const action of s.available){
        if(attempts>=maxAttempts||s.path.length>=maxDepth){budgetHit=true;continue;}
        attempts++;
        const path=[...s.path,{from:key,action}];
        try{
          const observed=await observe(path),next=identity(observed.state);
          if(!nodes.has(next)){nodes.set(next,{id:"s"+nodes.size,...observed.state,path});queue.push(next);if(captureState)measurements.set(next,observed.measurement);}
          else if(captureState&&JSON.stringify(measurements.get(next))!==JSON.stringify(observed.measurement))measurementConflict=true;
          transitions.push({from:s.id,action,to:nodes.get(next).id,status:"observed"});
        }catch{transitions.push({from:s.id,action,status:"unknown"});}
      }
    }
    return {schemaVersion:1,model:{probeIds:spec.probes.map(p=>p.id).sort(),actionIds:spec.actions.map(a=>a.id).sort()},start:"s0",states:[...nodes.values()].map(({path,...s})=>s),transitions,attempts,budgetHit,...(captureState?{measurementConflict,measurements:[...measurements].map(([key,measurement])=>({id:nodes.get(key).id,measurement}))}:{}),completeWithinProbeModel:!budgetHit&&!measurementConflict&&transitions.length>0&&transitions.every(t=>t.status==="observed"),scope:"approved local actions and visibility probes only; distinct hidden states can be indistinguishable"};
  }finally{await browser.close();}
}
