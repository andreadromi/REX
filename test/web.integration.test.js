import test from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {captureWeb} from "../src/adapters/web.js";
import {compare} from "../src/core.js";
import {comparePng} from "../src/adapters/png.js";
test("capture fixture, replay state and compare identical screenshots",{skip:process.env.REX_WEB_TEST!=="1",timeout:60000},async()=>{
  const html=await readFile(new URL("../examples/fixture/index.html",import.meta.url));
  const server=createServer((req,res)=>{res.writeHead(200,{"content-type":"text/html"});res.end(html);});
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const root=await mkdtemp(join(tmpdir(),"rex-web-"));
  try{
    const spec={approved:true,url:"http://127.0.0.1:"+server.address().port,states:[{id:"home",elements:{main:"main",toggle:"button"},visibleChecks:{advanced:"section"}},{id:"open",actions:[{type:"click",selector:"button"}],elements:{main:"main",toggle:"button",advanced:"section"},visibleChecks:{advanced:"section"}}]};
    const options={executablePath:process.env.REX_CHROMIUM_PATH};
    const a=await captureWeb(spec,join(root,"a"),options),b=await captureWeb(spec,join(root,"b"),options);
    assert.equal(a.states[0].checks.advanced,false);assert.equal(a.states[1].checks.advanced,true);
    assert.equal(compare(a,b).pass,true);
    assert.equal((await comparePng(join(root,"a","open.png"),join(root,"b","open.png"))).pass,true);
  }finally{server.close();await rm(root,{recursive:true,force:true});}
});

test("real browser detects intentional pixel drift and verifies recapture after correction",{skip:process.env.REX_WEB_TEST!=="1",timeout:60000},async()=>{
  let changed=false;
  const server=createServer((req,res)=>{
    res.writeHead(200,{"content-type":"text/html"});
    res.end('<!doctype html><style>html,body{margin:0;background:white}#box{width:16px;height:16px;background:'+(changed?'blue':'red')+'}</style><div id="box"></div>');
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  let root;
  try{
    root=await mkdtemp(join(tmpdir(),"rex-pixel-correction-"));
    const spec={approved:true,url:"http://127.0.0.1:"+server.address().port,viewport:{width:128,height:128},states:[{id:"home",elements:{box:"#box"}}]};
    const options={executablePath:process.env.REX_CHROMIUM_PATH};
    const tolerances={channelTolerance:0,maxChangedRatio:0,tileSize:16};
    const capture=async name=>{
      const directory=join(root,name);
      const snapshot=await captureWeb(spec,directory,options);
      return {snapshot,png:join(directory,"home.png")};
    };
    const reference=await capture("reference");
    changed=true;
    const target=await capture("changed");
    const drift=await comparePng(reference.png,target.png,tolerances);
    assert.equal(compare(reference.snapshot,target.snapshot).pass,false);
    assert.equal(drift.pass,false);
    assert.equal(drift.totalPixels,16384);
    assert.equal(drift.changedPixels,256);
    assert.deepEqual(drift.regions,[{x:0,y:0,width:16,height:16,changed:256}]);
    changed=false;
    const corrected=await capture("corrected");
    assert.equal(compare(reference.snapshot,corrected.snapshot).pass,true);
    const fixed=await comparePng(reference.png,corrected.png,tolerances);
    assert.equal(fixed.pass,true);
    assert.equal(fixed.changedPixels,0);
  }finally{
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
    if(root)await rm(root,{recursive:true,force:true});
  }
});
