import test from "node:test";
import assert from "node:assert/strict";
import {architecture} from "../src/architecture.js";
const sample={"schemaVersion":1,"producer":"fixture","functions":[{"id":"1","name":"main"},{"id":"2","name":"helper"}],"calls":[{"from":"1","to":"2"},{"from":"1","to":"2"}]};
test("static graph deduplicates edges",()=>{const r=architecture(sample);assert.equal(r.edgeCount,1);assert.equal(r.functions[0].id,"2");});
test("unknown endpoints rejected",()=>assert.throws(()=>architecture({...sample,calls:[{from:"1",to:"missing"}]})));
