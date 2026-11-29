export function explorationPlan(model,{maxDepth=8,limit=20}={}){
  const id=x=>typeof x==="string"&&x.length>0&&x.length<=256;
  if(!model||model.schemaVersion!==1||!id(model.start)||!Array.isArray(model.states)||!model.states.length||model.states.length>2000||!Array.isArray(model.transitions)||model.transitions.length>20000)throw TypeError("Invalid exploration model");
  if(!Number.isInteger(maxDepth)||maxDepth<0||maxDepth>50||!Number.isInteger(limit)||limit<1||limit>100)throw RangeError("Invalid exploration limits");
  const states=new Map(),edges=new Map(),seen=new Set();
  for(const state of model.states){
    if(!state||!id(state.id)||states.has(state.id)||!Array.isArray(state.actions)||state.actions.length>100)throw TypeError("Invalid state");
    const actions=new Map();
    for(const a of state.actions){
      if(!a||!id(a.id)||actions.has(a.id)||typeof a.approved!=="boolean")throw TypeError("Invalid action");
      actions.set(a.id,a);
    }
    states.set(state.id,actions);edges.set(state.id,[]);
  }
  if(!states.has(model.start))throw TypeError("Unknown start");
  for(const t of model.transitions){
    if(!t||!states.has(t.from)||!states.get(t.from).has(t.action)||!["observed","blocked","unknown"].includes(t.status)||(t.status==="observed"?!states.has(t.to):t.to!==undefined))throw TypeError("Invalid transition");
    const k=JSON.stringify([t.from,t.action]);
    if(seen.has(k))throw TypeError("Duplicate transition");
    seen.add(k);
    if(t.status==="observed"&&states.get(t.from).get(t.action).approved)edges.get(t.from).push(t);
  }
  const lex=(a,b)=>a<b?-1:a>b?1:0;
  for(const list of edges.values())list.sort((a,b)=>lex(a.action,b.action)||lex(a.to,b.to));
  const routes=new Map([[model.start,[]]]),queue=[model.start];
  for(let i=0;i<queue.length;i++){
    const from=queue[i],path=routes.get(from);
    if(path.length>=maxDepth)continue;
    for(const t of edges.get(from))if(!routes.has(t.to)){routes.set(t.to,[...path,{from,action:t.action,to:t.to}]);queue.push(t.to);}
  }
  const known=new Map(model.transitions.map(t=>[JSON.stringify([t.from,t.action]),t]));
  const tasks=[],blocked=[],unknown=[],deferred=[];
  let observed=0,approved=0;
  for(const [from,actions] of states){
    for(const [action,a] of actions){
      const t=known.get(JSON.stringify([from,action]));
      if(!a.approved){blocked.push({from,action,reason:"approval_required"});continue;}
      approved++;
      if(t?.status==="observed"){observed++;continue;}
      if(t?.status==="blocked"){blocked.push({from,action,reason:"observed_block"});continue;}
      if(t?.status==="unknown")unknown.push({from,action});
      const path=routes.get(from);
      if(!path||path.length>=maxDepth){deferred.push({from,action,reason:"outside_reachable_depth"});continue;}
      tasks.push({from,action,replay:path,reason:t?"retry_unknown_observation":"unexplored_approved_action"});
    }
  }
  tasks.sort((a,b)=>a.replay.length-b.replay.length||lex(a.from,b.from)||lex(a.action,b.action));
  const reachable=[...routes.keys()].sort(lex),unreachable=[...states.keys()].filter(s=>!routes.has(s)).sort(lex);
  return {next:tasks.slice(0,limit),remaining:tasks.length,blocked,unknown,deferred,reachable,unreachable,coverage:{approved,observed},completeWithinApprovedModel:approved>0&&observed===approved&&unreachable.length===0&&blocked.length===0,scope:"caller-supplied finite state model; no discovery or proof of complete application coverage"};
}
