import test from "node:test";
import assert from "node:assert/strict";
import {verifyContract} from "../src/contract.js";
const fixture={"schemaVersion":1,"cases":[{"id":"example","input":{"args":["sample"]},"status":"observed","output":{"exitCode":0,"stdout":"ok","stderr":""}}]};
const baseline={schemaVersion:1,scenarios:[{id:"cli",required:["io"],observations:{io:fixture}}]};
test("IO contracts require observed fixtures",()=>{assert.equal(verifyContract(baseline,baseline).pass,true);assert.equal(verifyContract(baseline,{schemaVersion:1,scenarios:[]}).pass,false);const target=structuredClone(baseline);target.scenarios[0].observations.io.cases[0].output.exitCode=2;assert.equal(verifyContract(baseline,target).pass,false);});
