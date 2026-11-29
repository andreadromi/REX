import test from "node:test";
import assert from "node:assert/strict";
import {auditResults} from "../src/audit.js";
test("all modalities pass",()=>assert.ok((()=>auditResults(["snapshot","pixels"],{snapshot:{pass:true},pixels:{pass:true}}).pass)()));
test("missing modality fails",()=>assert.ok((()=>!auditResults(["snapshot","pixels"],{snapshot:{pass:true}}).pass)()));
test("failed modality fails",()=>assert.ok((()=>!auditResults(["motion"],{motion:{pass:false}}).pass)()));
