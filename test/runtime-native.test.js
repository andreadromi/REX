import test from "node:test";
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {mkdtemp,readFile,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {captureRuntime} from "../src/runtime.js";

test("native compiled fixture captures exact bytes, exit status and resource-limit failures",{skip:process.env.REX_RUNTIME_NATIVE_TEST!=="1"||!['linux','darwin'].includes(process.platform)},async()=>{
  const root=await mkdtemp(join(tmpdir(),"rex-runtime-native-"));
  try{
    const source=join(root,"fixture.c"),executable=join(root,"fixture");
    await writeFile(source,`#include <stdio.h>
#include <string.h>
#include <unistd.h>
int main(int argc,char **argv){
  if(argc!=2)return 9;
  if(!strcmp(argv[1],"bytes")){unsigned char b[]={0,255,10};fwrite(b,1,sizeof b,stdout);fputs("native",stderr);return 0;}
  if(!strcmp(argv[1],"slow")){sleep(5);return 0;}
  if(!strcmp(argv[1],"large")){for(int i=0;i<10000;i++)putchar('x');return 0;}
  return 7;
}
`);
    execFileSync("cc",["-Wall","-Wextra","-Werror",source,"-o",executable],{timeout:15000});
    const executableSha256=createHash("sha256").update(await readFile(executable)).digest("hex");
    const result=await captureRuntime({schemaVersion:1,approved:true,executable,executableSha256,timeoutMs:1000,maxOutputBytes:64,cases:["bytes","failure","slow","large"].map(id=>({id,args:[id]}))});
    assert.deepEqual(result.cases[0].output,{exitCode:0,stdoutBase64:"AP8K",stderrBase64:"bmF0aXZl"});
    assert.deepEqual(result.cases[1].output,{exitCode:7,stdoutBase64:"",stderrBase64:""});
    assert.equal(result.cases[2].status,"unknown");
    assert.equal(result.cases[2].reason,"execution_failed_or_timed_out");
    assert.equal(result.cases[3].status,"unknown");
    assert.equal(result.cases[3].reason,"output_limit");
    assert.equal(result.provenance.executableSha256,executableSha256);
  }finally{await rm(root,{recursive:true,force:true});}
});
