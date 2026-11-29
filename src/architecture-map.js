import {ghidraQuery} from "./ghidra.js";
import {architecture} from "./architecture.js";
const lex=(a,b)=>a<b?-1:a>b?1:0;
// Iterative Kosaraju: bounded by the existing architecture inventory limits.
export function architectureMap(report,{expectedSha256,focus,limit=25}={}){
  if(typeof expectedSha256!=="string"||!/^[a-f0-9]{64}$/i.test(expectedSha256))throw Error("Expected artifact SHA-256 required");
  const identity=ghidraQuery(report,{expectedSha256,focus,limit});
  const graph=architecture(report),nodes=new Map(graph.functions.map(f=>[f.id,f]));
  const ids=[...nodes.keys()].sort(lex),out=new Map(ids.map(id=>[id,[]])),incoming=new Map(ids.map(id=>[id,[]]));
  for(const e of graph.calls){out.get(e.from).push(e.to);incoming.get(e.to).push(e.from);}
  const seen=new Set(),order=[];
  for(const id of ids){
    if(seen.has(id))continue;
    seen.add(id);const stack=[[id,0]];
    while(stack.length){const f=stack.at(-1),neighbors=out.get(f[0]);if(f[1]>=neighbors.length){order.push(f[0]);stack.pop();continue;}const next=neighbors[f[1]++];if(!seen.has(next)){seen.add(next);stack.push([next,0]);}}
  }
  const membership=new Map(),groups=[];
  for(let i=order.length-1;i>=0;i--){
    const id=order[i];if(membership.has(id))continue;
    const index=groups.length,members=[],stack=[id];membership.set(id,index);
    while(stack.length){const current=stack.pop();members.push(current);for(const next of incoming.get(current))if(!membership.has(next)){membership.set(next,index);stack.push(next);}}
    members.sort(lex);groups.push({id:members[0],members,incoming:new Set(),outgoing:new Set(),recursive:members.length>1||out.get(id).includes(id)});
  }
  for(const e of graph.calls){const a=membership.get(e.from),b=membership.get(e.to);if(a!==b){groups[a].outgoing.add(b);groups[b].incoming.add(a);}}
  const describe=g=>({id:g.id,size:g.members.length,recursive:g.recursive,inboundComponents:g.incoming.size,outboundComponents:g.outgoing.size,members:g.members.slice(0,limit).map(id=>({id,name:nodes.get(id).name,external:nodes.get(id).external}))});
  const ranked=[...groups].sort((a,b)=>b.members.length-a.members.length||b.incoming.size-a.incoming.size||lex(a.id,b.id));
  const roots=groups.filter(g=>!g.incoming.size&&g.members.some(id=>!nodes.get(id).external)).sort((a,b)=>lex(a.id,b.id));
  const external=graph.functions.filter(f=>f.external).sort((a,b)=>b.inbound-a.inbound||lex(a.id,b.id));
  let focused=null;
  if(focus!==undefined){
    const reachable=direction=>{const seen=new Set([focus]),queue=[focus];for(let i=0;i<queue.length;i++)for(const id of direction.get(queue[i]))if(!seen.has(id)){seen.add(id);queue.push(id);}return {total:queue.length-1,items:queue.slice(1,limit+1).map(id=>({id,name:nodes.get(id).name,external:nodes.get(id).external}))};};
    focused={function:identity.focus,component:describe(groups[membership.get(focus)]),reachableCallees:reachable(out),reachableCallers:reachable(incoming)};
  }
  return {schemaVersion:1,provider:"ghidra-architecture-map",program:identity.program,identity:identity.identity,truncated:graph.truncated,coverage:{functions:ids.length,calls:graph.edgeCount,components:groups.length,recursiveComponents:groups.filter(g=>g.recursive).length,rootCandidates:roots.length,externalFunctions:external.length,complete:false},components:ranked.slice(0,limit).map(describe),rootCandidates:roots.slice(0,limit).map(describe),externalDependencies:external.slice(0,limit),focus:focused,scope:"static reported call relationships only; strongly connected components are not semantic modules, roots are not verified entry points, and missing indirect/runtime calls remain unknown"};
}
