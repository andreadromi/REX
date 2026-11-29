import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {captureMotion,motionProfile} from "../src/motion-profile.js";
test("live CSS timeline sampling distinguishes geometry and opacity",{skip:process.env.REX_MOTION_BROWSER_TEST!=="1",timeout:60000},async()=>{
  const server=createServer((req,res)=>{const changed=req.url==="/changed";res.writeHead(200,{"content-type":"text/html"});res.end('<style>body{margin:0}#box{width:100px;height:100px;background:red;animation:move 1s linear both paused}@keyframes move{from{transform:translateX(0px);opacity:1}to{transform:translateX(100px);opacity:'+(changed?'0.9':'0.5')+'}}</style><div id="box"></div>');});
  server.listen(0,"127.0.0.1");await once(server,"listening");
  try{const url="http://127.0.0.1:"+server.address().port,spec={approved:true,url,selector:"#box"};const a=await captureMotion(spec,{executablePath:process.env.REX_CHROMIUM_PATH}),b=await captureMotion({...spec,url:url+"/changed"},{executablePath:process.env.REX_CHROMIUM_PATH});assert.ok(Math.abs(a.profile.frames.at(-1).values.x-100)<0.5);assert.ok(Math.abs(a.profile.frames.at(-1).values.opacity-0.5)<0.02);assert.deepEqual(motionProfile(a.profile,b.profile).issues.map(x=>x.channel),["opacity"]);}finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
