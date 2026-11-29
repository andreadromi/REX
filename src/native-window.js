import {screenBundle} from "./screen-goal.js";
import {encodePixels} from "./pixel-codec.js";
const positive=x=>Number.isSafeInteger(x)&&x>0&&x<=4294967295;
const rect=x=>x&&["x","y","width","height"].every(k=>typeof x[k]==="number"&&Number.isFinite(x[k]))&&x.width>0&&x.height>0;
const equal=(a,b)=>["x","y","width","height"].every(k=>Math.abs(a[k]-b[k])<=0.5);
function candidate(windows,bounds,windowId){
  if(!Array.isArray(windows)||windows.length>1000||!windows.every(w=>positive(w?.id)&&rect(w.bounds))||new Set(windows.map(w=>w.id)).size!==windows.length)throw Error("Invalid window inventory");
  const matches=windows.filter(w=>equal(w.bounds,bounds));
  if(matches.length!==1||matches[0].id!==windowId)throw Error("Window identity ambiguous or geometry differs");
  return matches[0];
}
export function nativeWindowBundle({pid,windowId,ax,before,after,image,excludedKinds=[],additionalScenarios=[]}){
  if(!positive(pid)||!positive(windowId)||ax?.capture?.pid!==pid||!rect(ax.capture.bounds)||ax.unit!=="pt"||ax.states?.length!==1)throw Error("Invalid native accessibility capture identity");
  const bounds=ax.capture.bounds,state=ax.states[0];
  if(!state.viewport||Math.abs(state.viewport.width-bounds.width)>0.5||Math.abs(state.viewport.height-bounds.height)>0.5)throw Error("Accessibility viewport differs from window bounds");
  for(const inventory of [before,after])if(inventory?.pid!==pid)throw Error("Window inventory PID mismatch");
  const a=candidate(before.windows,bounds,windowId),b=candidate(after.windows,bounds,windowId);
  if(!equal(a.bounds,b.bounds))throw Error("Window moved during capture");
  if(!image||!Number.isSafeInteger(image.width)||!Number.isSafeInteger(image.height))throw Error("Invalid native screenshot");
  const scale=image.width/bounds.width;
  if(scale<1||scale>4||Math.abs(image.height-bounds.height*scale)>1)throw Error("Inconsistent native screenshot scale");
  const snapshot={schemaVersion:1,unit:"pt",states:[{...state,id:"window"}]};
  const bundle={schemaVersion:1,snapshot,images:[{id:"window",...encodePixels(image)}],options:{kind:"desktop",excludedKinds,additionalScenarios}};
  return {bundle,...screenBundle(bundle),capture:{pid,windowId,scale},scope:"geometry-matched supplied macOS window measurements; no independent capture authentication or atomicity"};
}
