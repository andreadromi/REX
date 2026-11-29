import {exploreWeb} from "./web-explorer.js";
import {encodePixels} from "./pixel-codec.js";
import {explorationGoal} from "./exploration-goal.js";
const id=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
export async function captureExploration(spec,{chromium,executablePath,decodePng}={}){
  if(spec?.approved!==true)throw Error("Explicit local capture approval required");
  if(!Array.isArray(spec.actions)||!Array.isArray(spec.probes))throw Error("Approved actions and probes required");
  const mapping=spec.elements??Object.fromEntries([...spec.actions,...spec.probes].map(a=>[a.id,a.selector]));
  if(!mapping||typeof mapping!=="object"||Array.isArray(mapping)||!Object.keys(mapping).length||Object.keys(mapping).length>100||!Object.entries(mapping).every(([k,v])=>id(k)&&typeof v==="string"&&v.length>0&&v.length<=500))throw Error("Invalid screen element mapping");
  if(!spec.elements){const seen=new Map();for(const a of [...spec.actions,...spec.probes]){if(seen.has(a.id)&&seen.get(a.id)!==a.selector)throw Error("Ambiguous screen element mapping");seen.set(a.id,a.selector);}}
  let totalBytes=0;
  const captureState=async page=>{
    const snapshot=()=>page.evaluate(mapping=>{
      const elements=[];
      for(const [id,selector] of Object.entries(mapping)){
        const matches=document.querySelectorAll(selector);if(matches.length>1)throw Error("Ambiguous screen element");
        if(!matches.length)continue;
        const e=matches[0],r=e.getBoundingClientRect(),c=getComputedStyle(e);
        if(!r.width||!r.height||c.visibility!=="visible"||c.display==="none")continue;
        const style=Object.fromEntries(["color","backgroundColor","fontFamily","fontSize","fontWeight","borderRadius","boxShadow","opacity","padding","gap"].map(k=>[k,c[k]]));
        elements.push({id,role:e.getAttribute("role")||e.tagName.toLowerCase(),bounds:{x:r.x,y:r.y,width:r.width,height:r.height},style});
      }
      return {viewport:{width:innerWidth,height:innerHeight},elements};
    },mapping);
    const before=await snapshot();if(!before.elements.length)throw Error("No visible measured screen elements");
    const png=await page.screenshot({animations:"disabled",timeout:5000});
    if(JSON.stringify(await snapshot())!==JSON.stringify(before))throw Error("Screen changed during screenshot");
    if(png.length>16*1024*1024||png.length<24||png.subarray(0,8).toString("hex")!=="89504e470d0a1a0a"||png.toString("ascii",12,16)!=="IHDR"||png.readUInt32BE(16)!==before.viewport.width||png.readUInt32BE(20)!==before.viewport.height||before.viewport.width*before.viewport.height>4000000)throw Error("Invalid screenshot dimensions or size");
    const decoder=decodePng??(await import("pngjs")).PNG.sync.read;
    const pixels=encodePixels(decoder(png));
    const measurement={snapshot:before,pixels};
    totalBytes+=Buffer.byteLength(JSON.stringify(measurement));
    if(totalBytes>8*1024*1024)throw Error("Exploration measurement budget exhausted");
    return measurement;
  };
  const {measurements,...report}=await exploreWeb(spec,{chromium,executablePath,captureState});
  const bundle={schemaVersion:1,snapshot:{schemaVersion:1,unit:"css-px",states:measurements.map(({id,measurement})=>({id,...measurement.snapshot}))},images:measurements.map(({id,measurement})=>({id,...measurement.pixels})),options:{kind:"web",excludedKinds:spec.excludedKinds??[],additionalScenarios:spec.additionalScenarios??[]}};
  return {report,bundle,...explorationGoal(bundle,report),scope:"approved local fixture, mapped screen elements, visibility probes and approved actions only; screenshots are not simultaneous, and exhaustive discovery is not established"};
}
