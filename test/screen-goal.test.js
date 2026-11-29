import test from "node:test";
import assert from "node:assert/strict";
import {screenInventory,goalFromScreens,encodePixels} from "../src/screen-goal.js";
import {verifyContract} from "../src/contract.js";
const snap={schemaVersion:1,unit:"css-px",states:[{id:"home",viewport:{width:2,height:2},elements:[{id:"button",role:"button",bounds:{x:0,y:0,width:1,height:1},style:{color:"red"}}]}]};
const image={id:"home",width:2,height:2,data:new Uint8Array(16)};
const opts={excludedKinds:["interaction","animation"]};
test("screen goal requires pixels, behavior and animation unless reviewed exclusions",()=>{
 const r=goalFromScreens(snap,[image]);assert.equal(r.readyForApproval,false);assert.deepEqual(r.blockers.map(b=>b.kind),["interaction","animation"]);
 const missing=goalFromScreens(snap,[],opts);assert.equal(missing.readyForApproval,false);assert.equal(missing.blockers[0].modality,"pixels");
});
test("paired screen creates draft, approval still required",()=>{const r=goalFromScreens(snap,[image],opts);assert.equal(r.readyForApproval,true);assert.equal(r.approvalRequired,true);assert.deepEqual(r.policy.reference.scenarios[0].required,["snapshot","pixels"]);});
test("different pixel content fails comparison",()=>{const a=goalFromScreens(snap,[image],opts).policy.reference,b=goalFromScreens(snap,[{...image,data:new Uint8Array(16).fill(255)}],opts).policy.reference;assert.equal(verifyContract(a,b).pass,false);});
test("legacy and compact encodings compare equivalently",()=>{const a=goalFromScreens(snap,[image],opts).policy.reference,b=structuredClone(a);b.scenarios[0].observations.pixels={width:2,height:2,rgba:Array(16).fill(0)};assert.equal(verifyContract(a,b).pass,true);});
test("invalid or noncanonical base64 rejected",()=>{const a=goalFromScreens(snap,[image],opts).policy.reference,b=structuredClone(a);b.scenarios[0].observations.pixels.rgbaBase64="!".repeat(24);assert.throws(()=>verifyContract(a,b),/encoding/);b.scenarios[0].observations.pixels={...encodePixels(image),rgba:Array(16).fill(0)};assert.throws(()=>verifyContract(a,b),/encoding/);});
test("unmatched duplicate and mismatched captures rejected",()=>{assert.throws(()=>screenInventory(snap,[image,image]),/duplicate/);assert.throws(()=>screenInventory(snap,[{...image,id:"other"}]),/no matching/);assert.throws(()=>screenInventory(snap,[{...image,width:1}]),/viewport/);});
