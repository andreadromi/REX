#!/usr/bin/env node
import {readFile,stat} from "node:fs/promises";
import {ghidraQuery} from "./ghidra.js";
import {architectureMap} from "./architecture-map.js";
import {inspectArtifact} from "./artifact.js";
try{
  const args=process.argv.slice(2),map=args[0]==="--map";if(map)args.shift();
  const [report,artifact,focus,...extra]=args;
  if(!report||!artifact||extra.length)throw Error("Usage: node src/ghidra-cli.js [--map] <export.json> <authorized-original-file> [function-id]");
  const info=await stat(report);
  if(!info.isFile()||info.size>64000000)throw Error("Expected report <=64 MB");
  const {sha256}=await inspectArtifact(artifact);
  console.log(JSON.stringify((map?architectureMap:ghidraQuery)(JSON.parse(await readFile(report,"utf8")),{expectedSha256:sha256,focus}),null,2));
}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
