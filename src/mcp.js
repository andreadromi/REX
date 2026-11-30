// Stdio adapter. Remote report access is opt-in through trusted startup configuration.
import {invokeTool} from "./mcp-arguments.js";
import {Server} from "@modelcontextprotocol/sdk/server/index.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {ListToolsRequestSchema,CallToolRequestSchema} from "@modelcontextprotocol/sdk/types.js";
import {toolDefinitions} from "./mcp-catalog.js";
import {createReaBridge} from "./rea-bridge.js";
const server=new Server({name:"rex-fidelity",version:"0.5.0"},{capabilities:{tools:{}}});
const reaBridge=createReaBridge();
const definitions=await toolDefinitions(process.env,reaBridge);
server.onclose=()=>{void reaBridge.disconnect();};
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:definitions.map(([name,description,inputSchema])=>({name,description,inputSchema}))}));
server.setRequestHandler(CallToolRequestSchema,async({params})=>invokeTool(definitions,params));
await server.connect(new StdioServerTransport());
