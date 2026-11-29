const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const roles=new Set(["button","link","tab","checkbox","radio","switch","menuitem","combobox"]);
const probeRoles=new Set(["dialog","alertdialog","tabpanel","region","status","alert","menu","listbox","tree","progressbar"]);
const attributes=["data-rex-id","id","data-testid"];
export function proposeExploration(elements){
  if(!Array.isArray(elements)||elements.length>2000)throw Error("Invalid or oversized discovery inventory");
  const seen=new Map(),items=[];let unaddressable=0,ambiguous=0;
  for(const e of elements){
    if(!e||typeof e.role!=="string"||typeof e.tag!=="string"||typeof e.visible!=="boolean"||typeof e.enabled!=="boolean"||!e.identities||typeof e.identities!=="object"||Array.isArray(e.identities))throw Error("Invalid discovery element");
    const choices=attributes.filter(a=>id(e.identities[a])).map(a=>({attribute:a,value:e.identities[a]}));
    for(const c of choices){const key=c.attribute+":"+c.value;seen.set(key,(seen.get(key)??0)+1);}
    const action=roles.has(e.role)||["button","a","summary"].includes(e.tag);
    const probe=probeRoles.has(e.role)||["dialog","section","details"].includes(e.tag)||typeof e.identities["data-rex-id"]==="string";
    items.push({choices,action,probe,visible:e.visible,enabled:e.enabled});
  }
  const actions=[],probes=[];
  const used=new Set();
  for(const e of items){
    if(!e.action&&!e.probe)continue;
    if(!e.choices.length){unaddressable++;continue;}
    const choice=e.choices.find(c=>seen.get(c.attribute+":"+c.value)===1);
    if(!choice){ambiguous++;continue;}
    const base=choice.attribute+":"+choice.value,selector='['+choice.attribute+'="'+choice.value+'"]';
    // Namespaced deterministic identifiers, no raw UI labels or executable instructions.
    const identifier=choice.attribute==="id"?"id_":choice.attribute==="data-rex-id"?"rex_":"test_";
    if(identifier.length+choice.value.length>64){unaddressable++;continue;}
    const key=identifier+choice.value;if(used.has(key))throw Error("Duplicate generated identity");used.add(key);
    if(e.action)actions.push({id:key,selector,approved:false,currentlyAvailable:e.visible&&e.enabled});
    if(e.probe)probes.push({id:key,selector,currentlyVisible:e.visible});
  }
  const lex=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
  actions.sort(lex);probes.sort(lex);
  const counts={actions:actions.length,probes:probes.length,unaddressable,ambiguous,omittedActions:Math.max(0,actions.length-20),omittedProbes:Math.max(0,probes.length-30)};
  return {schemaVersion:1,actions:actions.slice(0,20),probes:probes.slice(0,30),counts,approvalRequired:true,scope:"candidate controls and visibility probes from supplied inventory; no actions approved or executed; discovery may miss dynamic states"};
}
export async function discoverLocalWeb(spec,{chromium:suppliedChromium,executablePath}={}){
  if(!spec||spec.approved!==true)throw Error("Explicit local discovery approval required");
  const url=new URL(spec.url);
  if(url.protocol!=="http:"||url.hostname!=="127.0.0.1"||url.username||url.password||url.hash)throw Error("Use an authorized 127.0.0.1 HTTP fixture");
  const chromium=suppliedChromium??(await import("playwright")).chromium;
  const browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  try{
    const context=await browser.newContext({serviceWorkers:"block",acceptDownloads:false});
    try{
      await context.route("**/*",route=>{const r=route.request();try{return new URL(r.url()).origin===url.origin&&["GET","HEAD"].includes(r.method())?route.continue():route.abort();}catch{return route.abort();}});
      if(typeof context.routeWebSocket!=="function")throw Error("Playwright 1.48+ required for WebSocket blocking");
      await context.routeWebSocket(/.*/,ws=>ws.close());
      const page=await context.newPage();page.on("dialog",d=>d.dismiss().catch(()=>{}));
      await page.goto(url.href,{waitUntil:"domcontentloaded",timeout:10000});
      if(new URL(page.url()).origin!==url.origin)throw Error("Unexpected navigation");
      const elements=await page.evaluate(()=>{
        const nodes=document.querySelectorAll("[id],[data-rex-id],[data-testid],button,a,summary,dialog,section,details,[role]");
        if(nodes.length>2000)throw Error("Discovery inventory limit exceeded");
        return Array.from(nodes,e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return {tag:e.tagName.toLowerCase(),role:e.getAttribute("role")??"",visible:r.width>0&&r.height>0&&c.visibility==="visible"&&c.display!=="none",enabled:!e.matches(":disabled,[aria-disabled=true]"),identities:Object.fromEntries(["data-rex-id","id","data-testid"].filter(a=>e.hasAttribute(a)).map(a=>[a,e.getAttribute(a)]))};});
      });
      return proposeExploration(elements);
    }finally{await context.close();}
  }finally{await browser.close();}
}
