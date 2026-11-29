// Optional stdio adapter. No file or process access; callers supply snapshots.
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ListToolsRequestSchema, CallToolRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { compare, direct } from "./core.js";
const server = new Server({name:"rex-fidelity",version:"0.1.0"},{capabilities:{tools:{}}});
const inputSchema={type:"object",properties:{reference:{type:"object"},target:{type:"object"},options:{type:"object",properties:{geometryTolerance:{type:"number",minimum:0},numericStyleTolerance:{type:"number",minimum:0}}}},required:["reference","target"]};
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[
  {name:"rex_compare",description:"Compare supplied authorized UI snapshots and return evidence and a scoped gate result.",inputSchema},
  {name:"rex_direct",description:"Prioritize observed discrepancies for the next correction cycle.",inputSchema}
]}));
server.setRequestHandler(CallToolRequestSchema,async({params})=>{
  try {
    if(!["rex_compare","rex_direct"].includes(params.name))throw new Error("Unknown tool");
    const {reference,target,options}=params.arguments??{};
    const report=compare(reference,target,options);
    return {content:[{type:"text",text:JSON.stringify(params.name==="rex_direct"?direct(report):report)}]};
  } catch(error) {
    return {isError:true,content:[{type:"text",text:String(error.message)}]};
  }
});
await server.connect(new StdioServerTransport());
