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
