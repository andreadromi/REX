import {spawn} from "node:child_process";
import {join,isAbsolute} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
export async function probeMcp({directory=root,timeoutMs=5000}={}){
  if(!isAbsolute(directory)||!Number.isInteger(timeoutMs)||timeoutMs<100||timeoutMs>30000)throw Error("Invalid local MCP probe options");
  const entry=join(directory,"src","mcp.js"),version="2025-03-26";
  const sample=v=>({schemaVersion:1,cases:[{id:"probe",input:1,status:"observed",output:v}]});
  return new Promise((resolve,reject)=>{
    const env=Object.fromEntries(["PATH","SystemRoot","WINDIR","TEMP","TMP","TMPDIR","HOME","USERPROFILE"].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]]));
    const child=spawn(process.execPath,[entry],{cwd:directory,env,stdio:["pipe","pipe","pipe"],windowsHide:true});
    let done=false,phase=0,buffer="",bytes=0,stderrBytes=0,names=[];
    const finish=(error,value)=>{if(done)return;done=true;clearTimeout(timer);child.stdin.destroy();child.kill();if(error)reject(error);else resolve(value);};
    const timer=setTimeout(()=>finish(Error("MCP probe timed out")),timeoutMs);
    const send=msg=>child.stdin.write(JSON.stringify({jsonrpc:"2.0",...msg})+"\n",e=>{if(e)finish(Error("MCP input failed"));});
    child.on("error",()=>finish(Error("MCP subprocess failed to start")));
    child.on("exit",()=>finish(Error("MCP subprocess exited before verification")));
    child.stdin.on("error",()=>finish(Error("MCP input failed")));
    child.stderr.on("data",b=>{stderrBytes+=b.length;if(stderrBytes>256000)finish(Error("MCP diagnostic output limit"));});
    const resultText=r=>{if(!Array.isArray(r?.content)||r.content.length!==1||r.content[0]?.type!=="text"||typeof r.content[0].text!=="string")throw Error("Invalid MCP tool response");return r.content[0].text;};
    const resultPass=(r,pass)=>{if(r?.isError!==undefined&&r.isError!==false)throw Error("Invalid MCP tool response");if(JSON.parse(resultText(r)).pass!==pass)throw Error("MCP verification result mismatch");};
    const resultError=(r,expected)=>{if(r?.isError!==true||!resultText(r).includes(expected))throw Error("MCP expected tool error missing");};
    const call=(id,name,args)=>send({id,method:"tools/call",params:{name,arguments:args}});
    const accept=m=>{
      if(m?.jsonrpc!=="2.0"||m.id!==phase+1||m.error||!m.result)throw Error("Unexpected MCP response");
      const r=m.result;
      if(phase===0){if(r.protocolVersion!==version||r.serverInfo?.name!=="rex-fidelity"||!r.capabilities?.tools)throw Error("Unexpected MCP initialization");phase++;send({method:"notifications/initialized"});send({id:2,method:"tools/list",params:{}});}
      else if(phase===1){if(!Array.isArray(r.tools)||r.tools.length>1000||r.nextCursor||!r.tools.every(t=>typeof t?.name==="string"))throw Error("Invalid MCP tools inventory");names=r.tools.map(t=>t.name);if(new Set(names).size!==names.length||!names.includes("rex_io")||!names.includes("rex_compile_goal"))throw Error("Required REX tools absent");phase++;call(3,"rex_io",{reference:sample(1),target:sample(1)});}
      else if(phase===2){resultPass(r,true);phase++;call(4,"rex_io",{reference:sample(1),target:sample(2)});}
      else if(phase===3){resultPass(r,false);phase++;call(5,"rex_io",{reference:sample(1)});}
      else if(phase===4){resultError(r,"Missing required tool argument: target");phase++;call(6,"rex_io",{reference:sample(1),target:sample(1),unexpected:true});}
      else if(phase===5){resultError(r,"Unexpected tool argument: unexpected");phase++;call(7,"rex_probe_unknown",{});}
      else if(phase===6){resultError(r,"Unknown tool");phase++;call(8,"rex_io",{reference:sample(1),target:sample(1)});}
      else{resultPass(r,true);finish(null,{pass:true,protocolVersion:version,tools:names.length,checks:["initialize","tools/list","equal IO","different IO","missing argument","extra argument","unknown tool","recovery"],scope:"local MCP stdio smoke test; no client GUI, permissions, capture or full workflow verification"});}
    };
    child.stdout.setEncoding("utf8");child.stdout.on("data",chunk=>{if(done)return;bytes+=Buffer.byteLength(chunk);if(bytes>1024*1024){finish(Error("MCP output limit"));return;}buffer+=chunk;try{let i;while(!done&&(i=buffer.indexOf("\n"))!==-1){const line=buffer.slice(0,i);buffer=buffer.slice(i+1);if(line.trim())accept(JSON.parse(line));}}catch(e){finish(Error("MCP probe failed: "+e.message));}});
    send({id:1,method:"initialize",params:{protocolVersion:version,capabilities:{},clientInfo:{name:"rex-probe",version:"1.0.0"}}});
  });
}
