#!/usr/bin/env node
import {readFile,stat} from "node:fs/promises";
import {verifyContract} from "./contract.js";
try{const [reference,target,...extra]=process.argv.slice(2);if(!reference||!target||extra.length)throw Error("Usage: node src/contract-cli.js reference.json target.json");const load=async path=>{const s=await stat(path);if(!s.isFile()||s.size>64000000)throw Error("Contract file must be <=64 MB");return JSON.parse(await readFile(path,"utf8"));};const r=verifyContract(await load(reference),await load(target));console.log(JSON.stringify(r,null,2));process.exitCode=r.pass?0:1;}catch(e){console.error("REX: "+e.message);process.exitCode=2;}
