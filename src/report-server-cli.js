#!/usr/bin/env node
import {reportServer} from "./report-server.js";
try{
 const [directory,portText="8765",...extra]=process.argv.slice(2);
 const port=Number(portText);
 if(!directory||extra.length||!Number.isInteger(port)||port<1024||port>65535)throw Error("Usage: node src/report-server-cli.js <trusted-report-directory> [port]");
 const server=reportServer({directory,key:process.env.REX_SERVER_KEY,nativeDirectory:process.env.REX_NATIVE_DIRECTORY});
 server.on("error",()=>{console.error("Unable to start report server");process.exitCode=2;});
 server.listen(port,"127.0.0.1",()=>console.log("REX report server listening on loopback port "+port));
}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
