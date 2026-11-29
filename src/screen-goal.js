import {compare} from "./core.js";
import {compileGoal} from "./auto-goal.js";
import {createHash} from "node:crypto";
import {encodePixels,decodePixels} from "./pixel-codec.js";
export {encodePixels} from "./pixel-codec.js";
const safeId=s=>typeof s==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
export function screenInventory(snapshot,images,{kind="web",excludedKinds=[],additionalScenarios=[]}={}){
  if(!["web","desktop","mobile","game"].includes(kind)||!Array.isArray(images)||!Array.isArray(additionalScenarios)||!Array.isArray(snapshot?.states)||snapshot.states.length>100)throw Error("Invalid screen inventory");
  compare(snapshot,snapshot);
  const byId=new Map();
  for(const i of images){
    if(!safeId(i?.id)||byId.has(i.id))throw Error("Invalid or duplicate image ID");
    byId.set(i.id,i);
  }
  const scenarios=snapshot.states.map(s=>{
    if(!safeId(s.id))throw Error("Invalid state ID");
    const image=byId.get(s.id),observations={snapshot:{schemaVersion:1,unit:snapshot.unit,states:[s]}};
    if(image){
      if(["css-px","device-px"].includes(snapshot.unit)&&(image.width!==s.viewport.width||image.height!==s.viewport.height))throw Error("Image dimensions differ from captured viewport");
      observations.pixels=encodePixels(image);
      byId.delete(s.id);
    }
    return {id:s.id,kind:"screen",observations};
  });
  if(byId.size)throw Error("Image has no matching snapshot state");
  return {schemaVersion:1,descriptor:{kind},scenarios:[...scenarios,...additionalScenarios],excludedKinds};
}
export function goalFromScreens(snapshot,images,options){
  const inventory=screenInventory(snapshot,images,options);
  const draft=compileGoal(inventory);
  return {...draft,inventoryDigest:createHash("sha256").update(JSON.stringify(inventory)).digest("hex"),scope:"paired supplied screenshots and structured snapshots; behavior and motion require measured scenarios or explicitly reviewed exclusions"};
}

export function screenBundle(bundle){
  if(!bundle||bundle.schemaVersion!==1||!Array.isArray(bundle.images)||bundle.images.length>100)throw Error("Invalid screen bundle");
  const images=bundle.images.map(i=>({id:i.id,...decodePixels(i)}));
  const inventory=screenInventory(bundle.snapshot,images,bundle.options);
  return {goal:compileGoal(inventory),target:{schemaVersion:1,scenarios:inventory.scenarios.map(s=>({id:s.id,observations:s.observations}))},scope:"supplied screen bundle; no live capture or freshness verification"};
}
