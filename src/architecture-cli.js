#!/usr/bin/env node
import {readFile,stat} from "node:fs/promises";
import {architecture} from "./architecture.js";
try{
  const [path,...extra]=process.argv.slice(2);
  if(!path||extra.length)throw Error("Usage: node src/architecture-cli.js <report.json>");
  const info=await stat(path);if(!info.isFile()||info.size>64000000)throw Error("Expected report <=64 MB");
  console.log(JSON.stringify(architecture(JSON.parse(await readFile(path,"utf8"))),null,2));
}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
