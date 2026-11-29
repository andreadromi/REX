import { compare } from "./core.js";

const identity=d=>JSON.stringify([d.kind,d.state,d.element,d.field]);
const index=items=>new Map(items.map(d=>[identity(d),d]));
function observable(diff,snapshot){
  const state=snapshot.states.find(s=>s.id===diff.state);
  if(["missing_state","unexpected_state"].includes(diff.kind))return true;
  if(!state)return false;
  if(["missing_element","unexpected_element","viewport","behavior"].includes(diff.kind))return true;
  return state.elements.some(e=>e.id===diff.element);
}
function distance(d){
  if(typeof d.expected!=="number"||typeof d.actual!=="number")return null;
  const n=Math.abs(d.expected-d.actual);
  return Number.isFinite(n)?n:null;
}
export function drift(reference,previous,target,options={}){
  const before=compare(reference,previous,options),after=compare(reference,target,options);
  const a=index(before.differences),b=index(after.differences);
  const result={fixed:[],obscured:[],regressions:[],newlyObserved:[],improved:[],worsened:[],persistent:[]};
  for(const [key,d] of a){
    const current=b.get(key);
    if(!current){result[observable(d,target)?"fixed":"obscured"].push(d);continue;}
    const x=distance(d),y=distance(current);
    if(x!==null&&y!==null&&y<x)result.improved.push({before:d,after:current});
    else if(x!==null&&y!==null&&y>x)result.worsened.push({before:d,after:current});
    else result.persistent.push({before:d,after:current});
  }
  for(const [key,d] of b)if(!a.has(key))result[observable(d,previous)?"regressions":"newlyObserved"].push(d);
  const counts=Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v.length]));
  const decision=after.pass?"complete":counts.regressions||counts.worsened||counts.obscured?"repair_regression":counts.newlyObserved?"investigate_new_evidence":"continue";
  return {pass:after.pass,decision,beforeRemaining:a.size,afterRemaining:b.size,counts,...result,scope:"change in measured discrepancies against the same supplied reference; not proof of complete equivalence"};
}
