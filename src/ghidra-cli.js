#!/usr/bin/env node
import {readFile,stat} from "node:fs/promises";
import {ghidraQuery} from "./ghidra.js";
import {inspectArtifact} from "./artifact.js";
try{
  const [report,artifact,focus,...extra]=process.argv.slice(2);
  if(!report||!artifact||extra.length)throw Error("Usage: node src/ghidra-cli.js <export.json> <authorized-original-file> [function-id]");
  const info=await stat(report);
  if(!info.isFile()||info.size>64000000)throw Error("Expected report <=64 MB");
  const {sha256}=await inspectArtifact(artifact);
  console.log(JSON.stringify(ghidraQuery(JSON.parse(await readFile(report,"utf8")),{expectedSha256:sha256,focus}),null,2));
}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
