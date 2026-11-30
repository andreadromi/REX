import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

// One isolated connection per REX catalog. Publish state only after discovery succeeds.
export function createReaBridge(makeClient=()=>new Client({name:"rex-fidelity",version:"0.5.0"},{capabilities:{}}),
 makeTransport=(command,args)=>new StdioClientTransport({command,args,stderr:"inherit"})){
  let client=null,tools=[],pending=null,generation=0;
  async function connect(command,args=[]){
    if(typeof command!=="string"||!command.trim())throw Error("REA command required");
    if(!Array.isArray(args)||!args.every(a=>typeof a==="string"))throw Error("REA args must be strings");
    if(client)return {connected:true,toolCount:tools.length,cached:true};
    if(pending)return pending;
    const epoch=generation;
    const task=(async()=>{
      const candidate=makeClient();
      try{
        const transport=makeTransport(command,args);
        candidate.onclose=()=>{if(client===candidate){client=null;tools=[];}};
        await candidate.connect(transport);
        const found=[],seen=new Set(),cursors=new Set();
        let cursor;
        do{
          const page=await candidate.listTools(cursor?{cursor}:{});
          if(!Array.isArray(page.tools))throw Error("Invalid REA tool list");
          for(const tool of page.tools){
            if(typeof tool.name!=="string"||!tool.name||seen.has(tool.name)||!tool.inputSchema||tool.inputSchema.type!=="object")throw Error("Invalid or duplicate REA tool");
            seen.add(tool.name);found.push(tool);
            if(found.length>10000)throw Error("REA tool limit exceeded");
          }
          cursor=page.nextCursor;
          if(cursor){if(typeof cursor!=="string"||cursors.has(cursor)||cursors.size>=100)throw Error("Invalid REA discovery cursor");cursors.add(cursor);}
        }while(cursor);
        if(epoch!==generation)throw Error("REA connection cancelled");
        client=candidate;tools=found;
        return {connected:true,toolCount:tools.length};
      }catch(error){try{await candidate.close();}catch{}throw error;}
    })();
    pending=task;
    try{return await task;}finally{if(pending===task)pending=null;}
  }
  async function disconnect(){
    generation++;const old=client;client=null;tools=[];const task=pending;pending=null;
    if(old)try{await old.close();}catch{}
    if(task)try{await task;}catch{}
  }
  return {connect,disconnect,connected:()=>client!==null,cachedTools:()=>tools.slice(),
    async call(name,args={}){
      if(!client)throw Error("REA provider not connected");
      if(typeof name!=="string"||!name||!tools.some(t=>t.name===name))throw Error("Unknown REA tool");
      if(!args||typeof args!=="object"||Array.isArray(args))throw Error("REA arguments must be an object");
      return client.callTool({name,arguments:args});
    }};
}
const bridge=createReaBridge();
export const connectRea=bridge.connect,reaConnected=bridge.connected,reaCachedTools=bridge.cachedTools,callRea=bridge.call,disconnectRea=bridge.disconnect;
