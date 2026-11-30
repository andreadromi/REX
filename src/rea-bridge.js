import {Client} from "@modelcontextprotocol/sdk/client/index.js";
import {StdioClientTransport} from "@modelcontextprotocol/sdk/client/stdio.js";

let client=null;
let cachedTools=null;

export async function connectRea(command,args=[]){
  if(client)return {connected:true,toolCount:cachedTools.length,cached:true};
  if(typeof command!=="string"||!command)throw Error("REA command required");
  if(!Array.isArray(args)||!args.every(a=>typeof a==="string"))throw Error("REA args must be strings");
  const transport=new StdioClientTransport({command,args,stderr:"pipe"});
  client=new Client({name:"rex-fidelity",version:"0.5.0"},{capabilities:{}});
  await client.connect(transport);
  const result=await client.listTools();
  cachedTools=result.tools||[];
  return {connected:true,toolCount:cachedTools.length};
}

export function reaConnected(){return client!==null;}

export function reaCachedTools(){return cachedTools??[];}

export async function callRea(name,arguments_={}){
  if(!client)throw Error("REA provider not connected");
  if(typeof name!=="string"||!name)throw Error("Tool name required");
  return client.callTool({name,arguments:arguments_});
}

export async function disconnectRea(){
  if(client){try{await client.close();}catch{}client=null;cachedTools=null;}
}
