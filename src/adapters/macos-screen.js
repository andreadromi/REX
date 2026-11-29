// Explicit, user-authorized capture of one macOS window; no agent-side permission bypass.
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,copyFile,rm} from "node:fs/promises";
import {constants} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
export async function captureWindow(windowId,output){
  if(process.platform!=="darwin")throw Error("Native window capture requires macOS");
  if(!Number.isInteger(windowId)||windowId<1||windowId>4294967295)throw Error("Provide the explicitly selected window ID");
  if(typeof output!=="string"||!output.toLowerCase().endsWith(".png"))throw Error("Choose a new PNG output path");
  const dir=await mkdtemp(join(tmpdir(),"rex-screen-"));
  try{
    const temp=join(dir,"capture.png");
    await promisify(execFile)("/usr/sbin/screencapture",["-x","-o","-t","png","-l",String(windowId),temp],{timeout:15000});
    await copyFile(temp,output,constants.COPYFILE_EXCL);
    return {windowId,output,scope:"single explicitly selected window; Screen Recording permission required"};
  }finally{await rm(dir,{recursive:true,force:true});}
}
