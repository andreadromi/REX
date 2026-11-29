import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {windowsWindowFiles} from "../src/native-window-files.js";
const bounds={x:0,y:0,width:2,height:2},report={schemaVersion:1,provider:"windows-uia",pid:7,windowId:"9",truncated:false,bounds,elements:[{id:"w",role:"Window",bounds,enabled:true}]};
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"rex-win-files-"));try{const spec={approved:true,pid:7,windowId:"9",beforePath:join(dir,"before.json"),afterPath:join(dir,"after.json"),pngPath:join(dir,"capture.png"),excludedKinds:["interaction","animation"]};const png=Buffer.alloc(24);Buffer.from("89504e470d0a1a0a","hex").copy(png);png.writeUInt32BE(13,8);png.write("IHDR",12);png.writeUInt32BE(2,16);png.writeUInt32BE(2,20);await writeFile(spec.beforePath,JSON.stringify(report));await writeFile(spec.afterPath,JSON.stringify(report));await writeFile(spec.pngPath,png);await fn(spec,png);}finally{await rm(dir,{recursive:true,force:true});}}
const decodePng=()=>({width:2,height:2,data:new Uint8Array(16)});
test("Windows files create measured draft without a separate AX file (mock decoder)",()=>fixture(async spec=>{const r=await windowsWindowFiles(spec,{decodePng});assert.equal(r.goal.readyForApproval,true);assert.equal(r.capture.unit,"device-px");}));
test("Windows capture files require approval and matching geometry",()=>fixture(async spec=>{await assert.rejects(windowsWindowFiles({...spec,approved:false},{decodePng}),/approval/);await writeFile(spec.afterPath,JSON.stringify({...report,bounds:{...bounds,x:10}}));await assert.rejects(windowsWindowFiles(spec,{decodePng}),/changed/);}));
test("Windows PNG dimensions bounded before invoking decoder",()=>fixture(async(spec,png)=>{png.writeUInt32BE(4000001,16);await writeFile(spec.pngPath,png);await assert.rejects(windowsWindowFiles(spec,{decodePng:()=>{throw Error("must not decode")}}),/oversized PNG/);}));
