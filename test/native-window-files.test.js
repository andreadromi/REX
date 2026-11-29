import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {nativeWindowFiles} from "../src/native-window-files.js";
const bounds={x:0,y:0,width:2,height:2},ax={schemaVersion:1,unit:"pt",capture:{pid:7,bounds},states:[{id:"window",viewport:{width:2,height:2},elements:[{id:"window",role:"AXWindow",bounds,style:{}}]}]},inventory={pid:7,windows:[{id:9,bounds}]};
async function fixture(fn){const dir=await mkdtemp(join(tmpdir(),"rex-window-files-"));try{const spec={approved:true,pid:7,windowId:9,axPath:join(dir,"ax.json"),beforePath:join(dir,"before.json"),afterPath:join(dir,"after.json"),pngPath:join(dir,"capture.png"),excludedKinds:["interaction","animation"]};const png=Buffer.alloc(24);Buffer.from("89504e470d0a1a0a","hex").copy(png);png.writeUInt32BE(13,8);png.write("IHDR",12);png.writeUInt32BE(4,16);png.writeUInt32BE(4,20);for(const [p,b] of [[spec.axPath,JSON.stringify(ax)],[spec.beforePath,JSON.stringify(inventory)],[spec.afterPath,JSON.stringify(inventory)],[spec.pngPath,png]])await writeFile(p,b);await fn(spec,png,dir);}finally{await rm(dir,{recursive:true,force:true});}}
const decodePng=()=>({width:4,height:4,data:new Uint8Array(64)});
test("file bridge produces reviewable native goal with mock decoder",()=>fixture(async spec=>{const r=await nativeWindowFiles(spec,{decodePng});assert.equal(r.goal.readyForApproval,true);assert.equal(r.capture.scale,2);}));
test("approval and regular file limits enforced",()=>fixture(async(spec,png,dir)=>{await assert.rejects(nativeWindowFiles({...spec,approved:false},{decodePng}),/approval/);await assert.rejects(nativeWindowFiles({...spec,axPath:dir},{decodePng}),/capture file/);}));
test("oversized PNG rejected before decode and wrong decoded shape fails",()=>fixture(async(spec,png)=>{await assert.rejects(nativeWindowFiles(spec,{decodePng:()=>({width:1,height:1,data:new Uint8Array(4)})}),/dimensions mismatch/);png.writeUInt32BE(4000000,16);await writeFile(spec.pngPath,png);await assert.rejects(nativeWindowFiles(spec,{decodePng:()=>{throw Error("must not decode")}}),/oversized PNG/);}));
