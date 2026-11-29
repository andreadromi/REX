import {compare} from "./core.js";
import {screenBundle} from "./screen-goal.js";
import {encodePixels,decodePixels} from "./pixel-codec.js";
const pidOk=x=>Number.isSafeInteger(x)&&x>0&&x<=4294967295;
const handleOk=x=>typeof x==="string"&&/^[1-9][0-9]{0,19}$/.test(x)&&BigInt(x)<=18446744073709551615n;
const boundsOk=b=>b&&["x","y","width","height"].every(k=>Number.isSafeInteger(b[k]))&&b.width>0&&b.height>0&&b.width*b.height<=4000000;
function validate(r,pid,windowId){
  if(r?.schemaVersion!==1||r.provider!=="windows-uia"||r.pid!==pid||r.windowId!==windowId||r.truncated!==false||!boundsOk(r.bounds)||!Array.isArray(r.elements)||!r.elements.length||r.elements.length>2000)throw Error("Invalid, truncated or mismatched Windows capture");
  if(r.elements.some(e=>!e||typeof e.id!=="string"||!/^w(?:\/[0-9]{1,4}){0,32}$/.test(e.id)||typeof e.role!=="string"||!e.role.length||e.role.length>128||!e.bounds||!["x","y","width","height"].every(k=>Number.isSafeInteger(e.bounds[k]))||e.bounds.width<=0||e.bounds.height<=0||typeof e.enabled!=="boolean"))throw Error("Invalid Windows element");
  return {schemaVersion:1,unit:"device-px",states:[{id:"window",viewport:{width:r.bounds.width,height:r.bounds.height},elements:r.elements.map(e=>({id:e.id,role:e.role,bounds:e.bounds,style:{}})),checks:Object.fromEntries(r.elements.map(e=>[e.id+":enabled",e.enabled]))}]};
}
export function windowsWindowBundle({pid,windowId,before,after,image,excludedKinds=[],additionalScenarios=[]}){
  if(!pidOk(pid)||!handleOk(windowId))throw Error("Expected selected PID and decimal window handle");
  const a=validate(before,pid,windowId),b=validate(after,pid,windowId);
  if(!["x","y","width","height"].every(k=>before.bounds[k]===after.bounds[k])||!compare(a,b,{geometryTolerance:0}).pass)throw Error("Window geometry or measured controls changed during capture");
  if(image?.width!==before.bounds.width||image?.height!==before.bounds.height)throw Error("Screenshot dimensions differ from physical window bounds");
  const bundle={schemaVersion:1,snapshot:a,images:[{id:"window",...encodePixels(image)}],options:{kind:"desktop",excludedKinds,additionalScenarios}};
  return {bundle,...screenBundle(bundle),capture:{pid,windowId,unit:"device-px"},scope:"supplied Windows UI Automation and selected-window image; no independent screenshot identity or atomic capture guarantee"};
}
export function windowsWindowDocument(input){return windowsWindowBundle({...input,image:decodePixels(input.image)});}
