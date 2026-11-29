import {motion} from "./intelligence.js";
const units={x:"css-px",y:"css-px",width:"css-px",height:"css-px",opacity:"ratio"};
const names=Object.keys(units).sort();
function validate(p){
  if(p?.schemaVersion!==1||p.method!=="seek-computed"||!Number.isFinite(p.durationMs)||p.durationMs<=0||p.durationMs>10000||!Array.isArray(p.frames)||p.frames.length<2||p.frames.length>241)throw Error("Invalid motion profile");
  let last=-1;
  for(const f of p.frames){
    if(!f||!Number.isFinite(f.t)||f.t<=last||!f.values||Object.keys(f.values).length!==names.length||!names.every(k=>Number.isFinite(f.values[k])&&Math.abs(f.values[k])<=1000000)||f.values.width<0||f.values.height<0||f.values.opacity<0||f.values.opacity>1)throw Error("Invalid motion frame");
    if(last>=0&&f.t-last>50.00001)throw Error("Motion sampling gap exceeds 50 ms");
    last=f.t;
  }
  if(p.frames[0].t!==0||last!==p.durationMs)throw Error("Motion timeline endpoints missing");
  return p;
}
export function motionProfile(reference,target){
  const a=validate(reference),b=validate(target);
  const channels=names.map(id=>({id,unit:units[id],...motion(a.frames.map(f=>({t:f.t,value:f.values[id]})),b.frames.map(f=>({t:f.t,value:f.values[id]})),{durationToleranceMs:24,valueTolerance:id==="opacity"?0.02:0.5})}));
  return {pass:channels.every(c=>c.pass),channels,issues:channels.filter(c=>!c.pass).map(c=>({channel:c.id,maxValueDifference:c.maxValueDifference,referenceDurationMs:c.referenceDurationMs,targetDurationMs:c.targetDurationMs})),scope:"bounded sampled computed geometry and opacity under controlled timeline seeking; not real-time frame delivery or complete visual equivalence"};
}
// Executed in a disposable fixture page by Playwright, with no injected external code.
export async function sampleAnimation(selector){
  const elements=document.querySelectorAll(selector);
  if(elements.length!==1)throw Error("Animation selector must match exactly one element");
  const element=elements[0],animations=document.getAnimations();
  if(animations.length!==1)throw Error("Expected exactly one document animation");
  const animation=animations[0],effect=animation.effect;
  if(!effect||effect.target!==element||effect.pseudoElement||animation.timeline!==document.timeline||animation.playbackRate!==1)throw Error("Unsupported animation target or timeline");
  const timing=effect.getComputedTiming(),duration=timing.endTime;
  if(!Number.isFinite(duration)||duration<=0||duration>10000)throw Error("Unsupported finite animation duration");
  animation.pause();await animation.ready;
  const count=Math.ceil(duration/45),frames=[];
  for(let i=0;i<=count;i++){
    const t=i===count?duration:duration*i/count;animation.currentTime=t;
    const r=element.getBoundingClientRect(),opacity=Number(getComputedStyle(element).opacity);
    if(!element.isConnected)throw Error("Animation target disappeared");
    frames.push({t,values:{x:r.x,y:r.y,width:r.width,height:r.height,opacity}});
  }
  return {schemaVersion:1,method:"seek-computed",durationMs:duration,frames};
}
export async function captureMotion(spec,{chromium:suppliedChromium,executablePath,timeoutMs=5000}={}){
  if(spec?.approved!==true||typeof spec.selector!=="string"||!spec.selector.length||spec.selector.length>500)throw Error("Explicit approval and animation selector required");
  if(!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>10000)throw Error("Invalid motion evaluation timeout");
  const url=new URL(spec.url);
  if(url.protocol!=="http:"||url.hostname!=="127.0.0.1"||url.username||url.password||url.hash)throw Error("Use an authorized 127.0.0.1 HTTP fixture");
  const chromium=suppliedChromium??(await import("playwright")).chromium,browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  try{
    const context=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:"block",acceptDownloads:false});
    try{
      await context.route("**/*",route=>{const r=route.request();try{return new URL(r.url()).origin===url.origin&&["GET","HEAD"].includes(r.method())?route.continue():route.abort();}catch{return route.abort();}});
      if(typeof context.routeWebSocket!=="function")throw Error("Playwright 1.48+ required for WebSocket blocking");
      await context.routeWebSocket(/.*/,ws=>ws.close());
      const page=await context.newPage();page.on("dialog",d=>d.dismiss().catch(()=>{}));
      await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:10000});
      if(new URL(page.url()).origin!==url.origin)throw Error("Unexpected navigation");
      let timer,profile;
      try{profile=await Promise.race([page.evaluate(sampleAnimation,spec.selector),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Motion evaluation timed out")),timeoutMs);})]);}
      finally{clearTimeout(timer);}
      if(new URL(page.url()).origin!==url.origin)throw Error("Unexpected navigation");
      validate(profile);
      return {profile,scenario:{id:"motion",kind:"animation",observations:{motion:profile}},scope:"selected finite animation in authorized local fixture; controlled timeline, not real-time playback"};
    }finally{await context.close();}
  }finally{await browser.close();}
}
