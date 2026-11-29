import {createHash} from "node:crypto";
import {explorationPlan} from "./explorer.js";
import {screenInventory} from "./screen-goal.js";
import {compileGoal} from "./auto-goal.js";
import {decodePixels} from "./pixel-codec.js";
const valid=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x);
const hash=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
const list=(x,max)=>{if(!Array.isArray(x)||!x.length||x.length>max||!x.every(valid)||new Set(x).size!==x.length)throw Error("Invalid declared exploration identities");return [...x].sort();};
export function explorationObservations(report){
  if(report?.schemaVersion!==1||!report.model||!Array.isArray(report.states)||!report.states.length||report.states.length>101||!Array.isArray(report.transitions)||report.transitions.length>100||typeof report.budgetHit!=="boolean")throw Error("Invalid exploration report");
  const probes=list(report.model.probeIds,30),actions=list(report.model.actionIds,20),ids=new Map(),signatures=new Set();
  const states=report.states.map(s=>{
    if(!valid(s?.id)||ids.has(s.id)||!s.visibility||Object.keys(s.visibility).length!==probes.length||!probes.every(p=>Object.hasOwn(s.visibility,p)&&typeof s.visibility[p]==="boolean")||!Array.isArray(s.available)||new Set(s.available).size!==s.available.length||!s.available.every(a=>actions.includes(a)))throw Error("Invalid exploration state");
    const available=[...s.available].sort(),key=hash([probes.map(p=>[p,s.visibility[p]]),available]);
    if(signatures.has(key))throw Error("Indistinguishable duplicate states");signatures.add(key);
    const id="s_"+key.slice(0,40);ids.set(s.id,id);return {id,actions:available.map(id=>({id,approved:true}))};
  });
  if(!ids.has(report.start))throw Error("Unknown exploration start");
  const transitions=report.transitions.map(t=>{
    if(!t||!ids.has(t.from)||!actions.includes(t.action)||!['observed','unknown','blocked'].includes(t.status)||(t.status==='observed'?!ids.has(t.to):t.to!==undefined))throw Error("Invalid exploration transition");
    return {from:ids.get(t.from),action:t.action,status:t.status,...(t.status==='observed'?{to:ids.get(t.to)}:{})};
  });
  const start=ids.get(report.start),plan=explorationPlan({schemaVersion:1,start,states,transitions},{maxDepth:50});
  const edges=new Map(transitions.map(t=>[t.from+':'+t.action,t]));
  const behavior=[{id:"scope",from:"m_"+hash([probes,actions]).slice(0,40),action:"start",to:start,status:"observed"}];
  for(const s of states)for(const a of s.actions){const edge=edges.get(s.id+':'+a.id);behavior.push({id:s.id+':'+a.id,from:s.id,action:a.id,to:edge?.to??"unobserved",status:edge?.status==='observed'?"observed":"unknown"});}
  const complete=plan.completeWithinApprovedModel&&!report.budgetHit&&report.measurementConflict!==true;
  if(!complete)behavior.push({id:"coverage",from:start,action:"coverage",to:"unobserved",status:"unknown"});
  return {start,states,transitions,behavior,completeWithinDeclaredModel:complete,coverage:plan.coverage,next:plan.next,stateIds:Object.fromEntries(ids),scope:"declared visibility and action model only; not exhaustive discovery or authenticated evidence"};
}
export function explorationGoal(bundle,report){
  if(bundle?.schemaVersion!==1||!Array.isArray(bundle.images)||!Array.isArray(bundle.snapshot?.states))throw Error("Invalid screen bundle");
  const graph=explorationObservations(report),mapping=graph.stateIds,seen=new Set();
  const states=bundle.snapshot.states.map(s=>{if(!Object.hasOwn(mapping,s.id)||seen.has(s.id))throw Error("Screen state does not match exploration");seen.add(s.id);return {...s,id:mapping[s.id]};});
  if(seen.size!==Object.keys(mapping).length)throw Error("Missing explored screen states");
  const images=bundle.images.map(i=>{if(!Object.hasOwn(mapping,i.id))throw Error("Image state does not match exploration");return {id:mapping[i.id],...decodePixels(i)};});
  const options=bundle.options??{},additionalScenarios=[...(options.additionalScenarios??[]),{id:"explored-behavior",kind:"interaction",observations:{behavior:graph.behavior}}];
  const inventory=screenInventory({...bundle.snapshot,states},images,{...options,additionalScenarios});
  return {goal:compileGoal(inventory),target:{schemaVersion:1,scenarios:inventory.scenarios.map(s=>({id:s.id,observations:s.observations}))},graph,scope:"screen and transition measurements supplied for declared explorer states; no live capture"};
}
