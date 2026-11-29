#!/usr/bin/env node
import {captureWindow} from "./adapters/macos-screen.js";
try{
  const [id,output,...extra]=process.argv.slice(2);
  if(!id||!output||extra.length||!/^[0-9]+$/.test(id))throw Error("Usage: node src/screen-cli.js <authorized-window-id> <new-output.png>");
  console.log(JSON.stringify(await captureWindow(Number(id),output),null,2));
}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
