import test from "node:test";
import assert from "node:assert/strict";
import {captureExploration} from "../src/exploration-capture.js";
const spec={approved:true,url:"http://127.0.0.1:8080/",actions:[{id:"toggle",selector:"button",approved:true}],probes:[{id:"panel",selector:"section"}],excludedKinds:["animation"]};
function mock({conflict=false,changed=false}={}){
  let contexts=0,closed=0,shots=0;
  const chromium={async launch(){return {async newContext(){contexts++;let visible=false,shot=false;
    const page={on(){},async goto(){},url(){return spec.url},locator(selector){return {async count(){return 1},async isVisible(){return selector==="button"||visible},async isEnabled(){return true},async click(){visible=!visible}}},async evaluate(){return {viewport:{width:2,height:2},elements:[{id:"toggle",role:"button",bounds:{x:0,y:0,width:1,height:1},style:{color:changed&&shot?"blue":"red"}}]}},async screenshot(){shot=true;shots++;const b=Buffer.alloc(25);Buffer.from("89504e470d0a1a0a","hex").copy(b);b.write("IHDR",12);b.writeUInt32BE(2,16);b.writeUInt32BE(2,20);b[24]=visible?255:conflict&&contexts>1?100:0;return b}};
    return {async route(){},async routeWebSocket(){},async newPage(){return page},async close(){closed++}}},async close(){closed++}}}};
  return {chromium,decodePng:b=>({width:2,height:2,data:new Uint8Array(16).fill(b[24])}),stats:()=>({contexts,closed,shots})};
}
test("same-session captures generate screen and behavior goals from explored states (mock)",async()=>{const m=mock(),r=await captureExploration(spec,m);assert.equal(r.goal.readyForApproval,true);assert.equal(r.report.states.length,2);assert.equal(r.bundle.images.length,2);assert.equal(r.goal.criteria.length,3);assert.deepEqual(m.stats(),{contexts:3,closed:4,shots:3});});
test("visual disagreement under same probe state blocks completion draft (mock)",async()=>{const r=await captureExploration(spec,mock({conflict:true}));assert.equal(r.report.measurementConflict,true);assert.equal(r.graph.completeWithinDeclaredModel,false);assert.equal(r.goal.readyForApproval,false);});
test("unstable screen acquisition closes resources and fails (mock)",async()=>{const m=mock({changed:true});await assert.rejects(captureExploration(spec,m),/Screen changed/);assert.deepEqual(m.stats(),{contexts:1,closed:2,shots:1});});
test("approval and ambiguous mapping refused before launch",async()=>{await assert.rejects(captureExploration({...spec,approved:false}),/approval/);await assert.rejects(captureExploration({...spec,probes:[{id:"toggle",selector:"section"}]}),/Ambiguous/);});
test("incomplete exploration budget cannot pass (mock)",async()=>{const r=await captureExploration({...spec,maxAttempts:1},mock());assert.equal(r.report.budgetHit,true);assert.equal(r.goal.readyForApproval,false);});
