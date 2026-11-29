// Read-only local fixture transport; explicitly approved UI actions may change fixture state.
import {mkdir,writeFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {compare} from "../core.js";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const selector=x=>typeof x==="string"&&x.length>0&&x.length<=500;
const mapping=x=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length<=100&&Object.entries(x).every(([k,v])=>id(k)&&selector(v));
export async function captureWeb(spec,outputDir,{chromium:supplied,executablePath}={}){
  if(spec?.approved!==true||!Array.isArray(spec.states)||!spec.states.length||spec.states.length>100)throw Error("Explicit approval and 1-100 capture states required");
  const url=new URL(spec.url);
  if(url.protocol!=="http:"||url.hostname!=="127.0.0.1"||url.username||url.password||url.hash)throw Error("Only authorized 127.0.0.1 HTTP fixtures are supported");
  const viewport=spec.viewport??{width:1280,height:800};
  if(![viewport.width,viewport.height].every(n=>Number.isInteger(n)&&n>=100&&n<=4000)||viewport.width*viewport.height>4000000)throw Error("Invalid viewport");
  const ids=new Set();
  for(const s of spec.states){
    if(!id(s?.id)||ids.has(s.id)||s.elements!==undefined&&!mapping(s.elements)||s.visibleChecks!==undefined&&!mapping(s.visibleChecks))throw Error("Invalid or duplicate capture state");ids.add(s.id);
    const start=new URL(s.path??url.href,url);if(start.origin!==url.origin||start.username||start.password||start.hash)throw Error("Cross-origin or unsupported state path");
    const actions=s.actions??[];if(!Array.isArray(actions)||actions.length>50||actions.some(a=>!selector(a?.selector)||!["click","fill","wait"].includes(a.type)||a.type==="fill"&&(typeof a.value!=="string"||a.value.length>2000)))throw Error("Invalid capture action");
  }
  const chromium=supplied??(await import("playwright")).chromium;
  await mkdir(outputDir,{mode:0o700});
  let browser;
  try{
    browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
    const snapshot={schemaVersion:1,unit:"css-px",states:[]};let total=0;
    for(const s of spec.states){
      const context=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:"block",acceptDownloads:false,locale:spec.locale??"en-US",colorScheme:spec.colorScheme??"light"});
      try{
        await context.route("**/*",route=>{const r=route.request();try{return new URL(r.url()).origin===url.origin&&["GET","HEAD"].includes(r.method())?route.continue():route.abort();}catch{return route.abort();}});
        if(typeof context.routeWebSocket!=="function")throw Error("Playwright 1.48+ required for WebSocket blocking");
        await context.routeWebSocket(/.*/,ws=>ws.close());
        const page=await context.newPage();page.on("dialog",d=>d.dismiss().catch(()=>{}));
        const local=()=>{if(new URL(page.url()).origin!==url.origin)throw Error("Unexpected navigation");};
        await page.goto(new URL(s.path??url.href,url).href,{waitUntil:"domcontentloaded",timeout:15000});local();
        for(const a of s.actions??[]){
          const loc=page.locator(a.selector);if(await loc.count()!==1)throw Error("Action selector must match exactly one element");
          if(a.type==="click")await loc.click({timeout:5000});else if(a.type==="fill")await loc.fill(a.value,{timeout:5000});else await loc.waitFor({state:"visible",timeout:5000});local();
        }
        const measure=async()=>{
          local();
          const elements=await page.evaluate(mapping=>{
            const styles=["color","backgroundColor","fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","borderRadius","borderWidth","borderColor","boxShadow","opacity","paddingTop","paddingRight","paddingBottom","paddingLeft","display","alignItems","justifyContent","gap"];
            const entries=mapping?Object.entries(mapping).map(([id,selector])=>{const matches=document.querySelectorAll(selector);if(matches.length!==1)throw Error("Selector must match exactly one element: "+id);return [id,matches[0]];}):Array.from(document.querySelectorAll("[data-rex-id],button,a,input,select,textarea,[role]")).map((e,i)=>[e.getAttribute("data-rex-id")||e.id||e.getAttribute("data-testid")||e.tagName.toLowerCase()+"-"+i,e]);
            if(entries.length>1000)throw Error("Element budget exceeded");
            return entries.filter(([,e])=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility==="visible"&&c.display!=="none";}).map(([id,e])=>{
              const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {id,role:e.getAttribute("role")||e.tagName.toLowerCase(),bounds:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(styles.map(k=>[k,c[k]])),...(e.matches("input,textarea,[contenteditable]")?{}:{text:(e.textContent??"").trim().slice(0,2000)})};
            });
          },s.elements??null);
          const checks={};for(const [id,sel] of Object.entries(s.visibleChecks??{})){const loc=page.locator(sel),count=await loc.count();if(count>1)throw Error("Ambiguous visibility check");checks[id]=count===1&&await loc.isVisible();}
          local();return {id:s.id,viewport,elements,checks};
        };
        const before=await measure(),png=await page.screenshot({animations:"disabled",timeout:5000});
        const after=await measure(),wrap=state=>({schemaVersion:1,unit:"css-px",states:[state]});
        if(!compare(wrap(before),wrap(after),{geometryTolerance:0,numericStyleTolerance:0}).pass)throw Error("State changed during screenshot");
        if(png.length<24||png.length>16*1024*1024||png.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||png.toString("ascii",12,16)!=="IHDR"||png.readUInt32BE(16)!==viewport.width||png.readUInt32BE(20)!==viewport.height)throw Error("Invalid screenshot dimensions");
        total+=png.length+Buffer.byteLength(JSON.stringify(before));if(total>64*1024*1024)throw Error("Capture output budget exceeded");
        snapshot.states.push(before);await writeFile(join(outputDir,s.id+".png"),png,{flag:"wx",mode:0o600});
      }finally{await context.close();}
    }
    await writeFile(join(outputDir,"snapshot.json"),JSON.stringify(snapshot,null,2)+"\n",{flag:"wx",mode:0o600});
    return snapshot;
  }catch(e){await rm(outputDir,{recursive:true,force:true});throw e;}
  finally{if(browser)await browser.close();}
}
