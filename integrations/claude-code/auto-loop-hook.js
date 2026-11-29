#!/usr/bin/env node
// Opt-in continuation for a single trusted, operator-selected mission.
import {nextIteration} from "../../src/loop.js";
import {open,stat,realpath} from "node:fs/promises";
import {isAbsolute,join} from "node:path";
async function exists(path){try{await stat(path);return true;}catch(e){if(e.code==="ENOENT")return false;throw e;}}
try{
  if(process.env.REX_AUTO_LOOP==="1"){
    const chunks=[];let size=0;
    for await(const chunk of process.stdin){size+=chunk.length;if(size>1000000)throw Error("Hook input too large");chunks.push(chunk);}
    const event=JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if(event?.hook_event_name!=="Stop")throw Error("Unexpected hook event");
    const dir=process.env.REX_MISSION_DIR,hash=process.env.REX_MISSION_POLICY_HASH;
    if(!dir||!isAbsolute(dir)||!/^[a-f0-9]{64}$/.test(hash??""))throw Error("An absolute approved mission and policy hash are required");
    const path=await realpath(dir);
    if(!await exists(join(path,"loop.cancel"))){
      const next=await nextIteration(path,{expectedPolicyHash:hash});
      if(next.decision==="continue"){
        // Exclusive per-attempt marker: an unchanged Stop event cannot keep the agent alive.
        let marker;
        try{marker=await open(join(path,".loop-"+next.attempt),"wx",0o600);}
        catch(e){if(e.code!=="EEXIST")throw e;}
        if(marker){await marker.close();console.log(JSON.stringify({decision:"block",reason:next.prompt}));}
        else console.error("REX: no new recorded attempt; continuation withheld. Mission remains incomplete.");
      }else if(next.decision==="stop_incomplete")console.error("REX: stopped incomplete; report unresolved requirements.");
    }else console.error("REX: continuation cancelled by operator; no completion claimed.");
  }
}catch(e){console.error("REX auto-loop unavailable; no completion established: "+e.message);}
