import test from "node:test";
import assert from "node:assert/strict";
import {scenarioModalities,defaultScenarioKinds,validateGoalScope} from "../src/goal-scope.js";

const ref={scenarios:[
  {id:"s1",required:["snapshot","pixels"],observations:{snapshot:{},pixels:{}}},
  {id:"s2",required:["behavior"],observations:{behavior:{}}},
  {id:"s3",required:["motion"],observations:{motion:{}}}
]};
const valid={kind:"desktop",excludedKinds:[],scenarios:[
  {id:"s1",kind:"screen"},
  {id:"s2",kind:"interaction"},
  {id:"s3",kind:"animation"}
]};

test("exports are frozen",()=>{assert.throws(()=>{scenarioModalities.newKey=1;});assert.throws(()=>{defaultScenarioKinds.desktop.push("x");});});

test("valid desktop scope accepted",()=>{validateGoalScope(valid,ref);});

test("valid cli scope accepted",()=>{
  const cliRef={scenarios:[{id:"c1",required:["io"],observations:{io:{}}}]};
  validateGoalScope({kind:"cli",excludedKinds:[],scenarios:[{id:"c1",kind:"io"}]},cliRef);
});

test("excluded kind covers missing category",()=>{
  const twoRef={scenarios:[{id:"s1",required:["snapshot","pixels"],observations:{snapshot:{},pixels:{}}},{id:"s2",required:["behavior"],observations:{behavior:{}}}]};
  validateGoalScope({kind:"web",excludedKinds:["animation"],scenarios:[{id:"s1",kind:"screen"},{id:"s2",kind:"interaction"}]},twoRef);
});

test("non-object scope rejected",()=>{
  for(const bad of [null,42,"str",[],undefined])assert.throws(()=>validateGoalScope(bad,ref),/Invalid AutoGoal scope/);
});

test("extra keys rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,extra:true},ref),/Invalid AutoGoal scope/);
});

test("unknown kind rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,kind:"unknown"},ref),/Invalid AutoGoal scope/);
});

test("duplicate excludedKinds rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,excludedKinds:["io","io"]},ref),/Invalid AutoGoal scope/);
});

test("invalid excludedKind value rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,excludedKinds:["nonexistent"]},ref),/Invalid AutoGoal scope/);
});

test("scenario count mismatch rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,scenarios:valid.scenarios.slice(0,2)},ref),/Invalid AutoGoal scope/);
});

test("scenarios not array rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,scenarios:"bad"},ref),/Invalid AutoGoal scope/);
});

test("scenario with unknown id rejected",()=>{
  const bad={...valid,scenarios:[...valid.scenarios.slice(0,2),{id:"unknown",kind:"animation"}]};
  assert.throws(()=>validateGoalScope(bad,ref),/Invalid AutoGoal scenario scope/);
});

test("duplicate scenario ids rejected",()=>{
  const bad={...valid,scenarios:[valid.scenarios[0],{id:"s1",kind:"interaction"},{id:"s3",kind:"animation"}]};
  assert.throws(()=>validateGoalScope(bad,ref),/Invalid AutoGoal scenario scope/);
});

test("scenario kind in excludedKinds rejected",()=>{
  assert.throws(()=>validateGoalScope({...valid,excludedKinds:["screen"]},ref),/Invalid AutoGoal scenario scope/);
});

test("scenario with extra keys rejected",()=>{
  const bad={...valid,scenarios:[{id:"s1",kind:"screen",extra:1},valid.scenarios[1],valid.scenarios[2]]};
  assert.throws(()=>validateGoalScope(bad,ref),/Invalid AutoGoal scenario scope/);
});

test("non-object scenario rejected",()=>{
  const bad={...valid,scenarios:["bad",valid.scenarios[1],valid.scenarios[2]]};
  assert.throws(()=>validateGoalScope(bad,ref),/Invalid AutoGoal scenario scope/);
});

test("modality mismatch in reference rejected",()=>{
  const badRef={scenarios:[
    {id:"s1",required:["snapshot"],observations:{snapshot:{}}},
    {id:"s2",required:["behavior"],observations:{behavior:{}}},
    {id:"s3",required:["motion"],observations:{motion:{}}}
  ]};
  assert.throws(()=>validateGoalScope(valid,badRef),/AutoGoal scope and contract modalities differ/);
});

test("extra observation key in reference rejected",()=>{
  const badRef={scenarios:[
    {id:"s1",required:["snapshot","pixels"],observations:{snapshot:{},pixels:{},extra:{}}},
    {id:"s2",required:["behavior"],observations:{behavior:{}}},
    {id:"s3",required:["motion"],observations:{motion:{}}}
  ]};
  assert.throws(()=>validateGoalScope(valid,badRef),/AutoGoal scope and contract modalities differ/);
});

test("missing required category without exclusion rejected",()=>{
  const twoRef={scenarios:[{id:"s1",required:["snapshot","pixels"],observations:{snapshot:{},pixels:{}}},{id:"s2",required:["behavior"],observations:{behavior:{}}}]};
  assert.throws(()=>validateGoalScope({kind:"desktop",excludedKinds:[],scenarios:[{id:"s1",kind:"screen"},{id:"s2",kind:"interaction"}]},twoRef),/AutoGoal scope omits a required category/);
});
