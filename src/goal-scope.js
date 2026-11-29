// Persist and validate the reviewed AutoGoal category scope, not only its measurements.
const frozen=o=>Object.freeze(Object.fromEntries(Object.entries(o).map(([k,v])=>[k,Object.freeze(v)])));
export const scenarioModalities=frozen({screen:["snapshot","pixels"],interaction:["behavior"],animation:["motion"],io:["io"]});
export const defaultScenarioKinds=frozen({desktop:["screen","interaction","animation"],web:["screen","interaction","animation"],mobile:["screen","interaction","animation"],game:["screen","interaction","animation"],cli:["io"],api:["io"],file:["io"]});
const known=(o,k)=>typeof k==="string"&&Object.hasOwn(o,k);
const object=o=>o!==null&&typeof o==="object"&&!Array.isArray(o);
export function validateGoalScope(scope,reference){
  if(!object(scope)||Object.keys(scope).some(k=>!["kind","excludedKinds","scenarios"].includes(k))||!known(defaultScenarioKinds,scope.kind)||!Array.isArray(scope.excludedKinds)||new Set(scope.excludedKinds).size!==scope.excludedKinds.length||scope.excludedKinds.some(k=>!known(scenarioModalities,k))||!Array.isArray(scope.scenarios)||scope.scenarios.length!==reference.scenarios.length)throw Error("Invalid AutoGoal scope");
  const seen=new Set(),kinds=new Set(),byId=new Map(reference.scenarios.map(s=>[s.id,s]));
  for(const s of scope.scenarios){
    if(!object(s)||Object.keys(s).some(k=>!["id","kind"].includes(k))||typeof s.id!=="string"||!byId.has(s.id)||seen.has(s.id)||!known(scenarioModalities,s.kind)||scope.excludedKinds.includes(s.kind))throw Error("Invalid AutoGoal scenario scope");
    seen.add(s.id);kinds.add(s.kind);
    const required=scenarioModalities[s.kind],baseline=byId.get(s.id);
    if(baseline.required.length!==required.length||!required.every(m=>baseline.required.includes(m))||Object.keys(baseline.observations).some(m=>!required.includes(m)))throw Error("AutoGoal scope and contract modalities differ");
  }
  if(defaultScenarioKinds[scope.kind].some(k=>!kinds.has(k)&&!scope.excludedKinds.includes(k)))throw Error("AutoGoal scope omits a required category");
}
