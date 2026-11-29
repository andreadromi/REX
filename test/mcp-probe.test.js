import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,mkdir,writeFile,rm} from "node:fs/promises";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {probeMcp} from "../src/mcp-probe.js";
async function fixture(mode,fn){const directory=await mkdtemp(join(tmpdir(),"rex-probe-"));try{await mkdir(join(directory,"src"));await writeFile(join(directory,"src","mcp.js"),"const mode="+JSON.stringify(mode)+";\n"+String.raw`const rl=require('node:readline').createInterface({input:process.stdin});rl.on('line',line=>{const m=JSON.parse(line);if(mode==='hang')return;if(mode==='exit')process.exit(3);if(mode==='bad'){console.log('not json');return;}if(m.id===undefined)return;let result;if(m.id===1)result={protocolVersion:m.params.protocolVersion,serverInfo:{name:'rex-fidelity'},capabilities:{tools:{}}};else if(m.id===2)result={tools:mode==='missing'?[]:[{name:'rex_io'},{name:'rex_compile_goal'}]};else{const a=m.params.arguments;result={content:[{type:'text',text:JSON.stringify({pass:mode==='always-pass'||a.reference.cases[0].output===a.target.cases[0].output})}]};}console.log(JSON.stringify({jsonrpc:'2.0',id:m.id,result}));});`);await fn(directory);}finally{await rm(directory,{recursive:true,force:true});}}
test("stdio handshake and positive/negative calls via synthetic server",()=>fixture("ok",async directory=>{const r=await probeMcp({directory});assert.equal(r.pass,true);assert.equal(r.tools,2);assert.equal(r.checks.length,4);}));
test("always-pass server fails negative probe",()=>fixture("always-pass",async directory=>{await assert.rejects(probeMcp({directory}),/result mismatch/);}));
test("missing tools, malformed output and early exit refuse success",async()=>{for(const [mode,pattern] of [["missing",/tools absent/],["bad",/probe failed/],["exit",/exited before/]])await fixture(mode,async directory=>{await assert.rejects(probeMcp({directory}),pattern);});});
test("hung server terminates within bounded timeout",()=>fixture("hang",async directory=>{await assert.rejects(probeMcp({directory,timeoutMs:100}),/timed out/);}));
test("actual REX MCP handshake (requires installed SDK)",{skip:process.env.REX_MCP_PROBE_TEST!=="1"},async()=>{assert.equal((await probeMcp({timeoutMs:15000})).pass,true);});
