#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { compare, direct } from "./core.js";
try {
  const [command, reference, target, ...extra] = process.argv.slice(2);
  if (!["compare","direct","gate"].includes(command) || !reference || !target || extra.length) {
    throw new Error("Usage: rex <compare|direct|gate> <reference.json> <target.json>");
  }
  const load = async (path) => JSON.parse(await readFile(path, "utf8"));
  const report = compare(await load(reference), await load(target));
  process.stdout.write(JSON.stringify(command==="direct"?direct(report):report,null,2)+"\n");
  process.exitCode = command==="gate" && !report.pass ? 1 : 0;
} catch (error) {
  process.stderr.write("REX: "+error.message+"\n");
  process.exitCode=2;
}
