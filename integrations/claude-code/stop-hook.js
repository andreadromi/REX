#!/usr/bin/env node
// Opt-in hook for a deliberately configured local session. It does not start tools or override permissions.
import {readFile} from "node:fs/promises";
import {evaluate} from "../../src/session.js";
try {
  const chunks=[];let size=0;
  for await(const chunk of process.stdin){size+=chunk.length;if(size>1000000)throw Error("Hook input too large");chunks.push(chunk);}
  const event=JSON.parse(Buffer.concat(chunks).toString("utf8"));
  // Prevent an unbounded Stop-hook loop.
  if(!event.stop_hook_active&&process.env.REX_SESSION&&process.env.REX_TARGET_SNAPSHOT){
    const target=JSON.parse(await readFile(process.env.REX_TARGET_SNAPSHOT,"utf8"));
    const result=await evaluate(process.env.REX_SESSION,target,{recordAttempt:false});
    if(["correct","collect_evidence"].includes(result.decision.action)){
      console.log(JSON.stringify({decision:"block",reason:"REX: last supplied snapshot has "+result.differences.length+" discrepancies. Recapture after correction; respect permissions and budgets. "+JSON.stringify(result.tasks.slice(0,3))}));
    }else if(result.decision.action==="stop"){
      console.error("REX: correction budget or stall limit reached; report remaining differences rather than claiming completion.");
    }
  }
}catch(e){console.error("REX hook unavailable: "+e.message);}
