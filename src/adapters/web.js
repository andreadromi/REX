// Browser capture of explicitly authorized local test applications. Optional Playwright.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
export async function captureWeb(spec,outputDir) {
  if(!spec||!Array.isArray(spec.states)||!spec.states.length||spec.states.length>100)throw new Error("Provide 1-100 capture states");
  const url=new URL(spec.url);
  if(!["http:","https:"].includes(url.protocol)||!["localhost","127.0.0.1","[::1]"].includes(url.hostname)||url.username||url.password)throw new Error("Only explicitly authorized local HTTP(S) test apps are supported");
  const viewport=spec.viewport??{width:1280,height:800};
  if(![viewport.width,viewport.height].every(n=>Number.isInteger(n)&&n>=100&&n<=4000))throw new Error("Invalid viewport");
  const {chromium}=await import("playwright");
  const browser=await chromium.launch({headless:true});
  try {
    await mkdir(outputDir,{recursive:true});
    const context=await browser.newContext({viewport,deviceScaleFactor:1,serviceWorkers:"block",locale:spec.locale??"en-US",colorScheme:spec.colorScheme??"light"});
    // Block cross-origin requests and external navigation.
    await context.route("**/*",route=>{try{return new URL(route.request().url()).origin===url.origin?route.continue():route.abort();}catch{return route.abort();}});
    const snapshot={schemaVersion:1,unit:"css-px",states:[]};
    const ids=new Set();
    for(const s of spec.states){
      if(!s||typeof s.id!=="string"||!/^[a-zA-Z0-9_-]{1,64}$/.test(s.id)||ids.has(s.id))throw new Error("Invalid or duplicate state ID");
      ids.add(s.id);
      const page=await context.newPage();
      try{
        const start=new URL(s.path??url.href,url);
        if(start.origin!==url.origin)throw new Error("Cross-origin state path");
        await page.goto(start.href,{waitUntil:"domcontentloaded",timeout:15000});
        if(!Array.isArray(s.actions??[])||(s.actions??[]).length>50)throw new Error("Too many actions");
        for(const a of s.actions??[]){
          if(!a||typeof a.selector!=="string")throw new Error("Actions require selectors");
          const loc=page.locator(a.selector);
          if(a.type==="click")await loc.click({timeout:5000});
          else if(a.type==="fill"&&typeof a.value==="string")await loc.fill(a.value,{timeout:5000});
          else if(a.type==="wait")await loc.waitFor({state:"visible",timeout:5000});
          else throw new Error("Unsupported action");
        }
        if(new URL(page.url()).origin!==url.origin)throw new Error("Unexpected navigation");
        const elements=await page.evaluate(mapping=>{
          const styles=["color","backgroundColor","fontFamily","fontSize","fontWeight","lineHeight","letterSpacing","borderRadius","borderWidth","borderColor","boxShadow","opacity","paddingTop","paddingRight","paddingBottom","paddingLeft","display","alignItems","justifyContent","gap"];
          const entries=mapping?Object.entries(mapping).map(([id,selector])=>{const matches=document.querySelectorAll(selector);if(matches.length!==1)throw new Error("Selector must match exactly one element: "+id);return [id,matches[0]];}):Array.from(document.querySelectorAll("[data-rex-id],button,a,input,select,textarea,[role]")).map((e,i)=>[e.getAttribute("data-rex-id")||e.id||e.getAttribute("data-testid")||e.tagName.toLowerCase()+"-"+i,e]);
          return entries.filter(([,e])=>{const r=e.getBoundingClientRect();const c=getComputedStyle(e);return r.width>0&&r.height>0&&c.visibility!=="hidden"&&c.display!=="none";}).map(([id,e])=>{
            const r=e.getBoundingClientRect(),c=getComputedStyle(e);
            const role=e.getAttribute("role")||e.tagName.toLowerCase();
            return {id,role,bounds:{x:r.x,y:r.y,width:r.width,height:r.height},style:Object.fromEntries(styles.map(k=>[k,c[k]])),...(e.matches("input,textarea,[contenteditable]")?{}:{text:(e.textContent??"").trim().slice(0,2000)})};
          });
        },s.elements??null);
        const checks={};
        for(const [id,selector] of Object.entries(s.visibleChecks??{}))checks[id]=await page.locator(selector).first().isVisible();
        const state={id:s.id,viewport,elements,checks};
        snapshot.states.push(state);
        await page.screenshot({path:join(outputDir,s.id+".png"),animations:"disabled"});
      }finally{await page.close();}
    }
    await writeFile(join(outputDir,"snapshot.json"),JSON.stringify(snapshot,null,2)+"\n",{mode:0o600});
    return snapshot;
  }finally{await browser.close();}
}
