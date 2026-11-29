import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
const html=await readFile(new URL("./index.html",import.meta.url));
const server=createServer((req,res)=>{if(req.method!=="GET"||req.url!=="/"){res.writeHead(404).end();return;}res.writeHead(200,{"content-type":"text/html; charset=utf-8","cache-control":"no-store"});res.end(html);});
server.listen(3000,"127.0.0.1",()=>console.log("REX fixture on http://127.0.0.1:3000"));
