import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {exploreWeb} from "../src/web-explorer.js";
test("rejects unapproved and non-local targets before launch",async()=>{
 const spec={url:"http://127.0.0.1:3000",actions:[{id:"toggle",selector:"button",approved:false}],probes:[{id:"panel",selector:"section"}]};
 await assert.rejects(exploreWeb(spec),/approved/);
 await assert.rejects(exploreWeb({...spec,url:"https://example.com"}),/authorized/);
});
test("real browser discovers reversible fixture states and respects budget",{skip:process.env.REX_WEB_EXPLORER_TEST!=="1",timeout:90000},async()=>{
 const server=createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html"});res.end('<button onclick="document.querySelector(\'section\').hidden=!document.querySelector(\'section\').hidden">Toggle</button><section hidden>Panel</section>');});
 server.listen(0,"127.0.0.1");await once(server,"listening");
 try{
  const spec={url:"http://127.0.0.1:"+server.address().port,actions:[{id:"toggle",selector:"button",approved:true}],probes:[{id:"panel",selector:"section"}]};
  const options={executablePath:process.env.REX_CHROMIUM_PATH};
  const r=await exploreWeb(spec,options);assert.equal(r.states.length,2);assert.equal(r.transitions.length,2);assert.equal(r.completeWithinProbeModel,true);
  assert.equal(r.states[0].visibility.panel,false);assert.equal(r.states[1].visibility.panel,true);
  const limited=await exploreWeb({...spec,maxAttempts:1},options);assert.equal(limited.budgetHit,true);assert.equal(limited.completeWithinProbeModel,false);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
