import {Server} from "@modelcontextprotocol/sdk/server/index.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {ListToolsRequestSchema,CallToolRequestSchema} from "@modelcontextprotocol/sdk/types.js";
const server=new Server({name:"rea-fixture",version:"1.0.0"},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[{name:"fixture_analysis",description:"Analyze a disposable fixture",inputSchema:{type:"object",properties:{},additionalProperties:false}}]}));
server.setRequestHandler(CallToolRequestSchema,async()=>({content:[{type:"text",text:"fixture result"}],structuredContent:{fixture:true}}));
await server.connect(new StdioServerTransport());
