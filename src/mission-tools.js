import {isAbsolute} from "node:path";
import {realpath} from "node:fs/promises";
import {missionStatus,recordMission} from "./mission-session.js";
import {nextIteration} from "./loop.js";

// Only a trusted operator may select a mission and enable writes at startup.
export async function missionTools(env=process.env){
  const directory=env.REX_MISSION_DIR,expectedPolicyHash=env.REX_MISSION_POLICY_HASH,mode=env.REX_MISSION_MODE??"read";
  if(!directory){if(expectedPolicyHash||env.REX_MISSION_MODE!==undefined)throw Error("Mission configuration requires REX_MISSION_DIR");return [];}
  if(typeof directory!=="string"||!isAbsolute(directory)||typeof expectedPolicyHash!=="string"||!/^[a-f0-9]{64}$/.test(expectedPolicyHash)||!["read","write"].includes(mode))throw Error("Configure an absolute mission directory, approved policy hash and read/write mode");
  const dir=await realpath(directory);
  await missionStatus(dir,{expectedPolicyHash});
  const schema=(properties,required)=>({type:"object",properties,required,additionalProperties:false});
  const validArgs=(args,keys)=>{if(!args||typeof args!=="object"||Array.isArray(args)||Object.keys(args).some(k=>!keys.includes(k)))throw Error("Unexpected mission tool arguments");};
  const tools=[
    ["rex_mission_status","Read the operator-selected persistent mission and its next evidence tasks.",schema({},[]),async args=>{validArgs(args,[]);return missionStatus(dir,{expectedPolicyHash});}]
  ];
  tools.push(["rex_next_iteration","Generate a continuation or incomplete-stop directive from the selected mission's latest persisted observations.",schema({},[]),async args=>{validArgs(args,[]);return nextIteration(dir,{expectedPolicyHash});}]);
  if(mode==="write")tools.push(["rex_mission_record","Record supplied observations in the operator-approved mission; use its current attempt number. Does not execute or capture software.",schema({input:{type:"object"},expectedAttempt:{type:"integer",minimum:0}},["input","expectedAttempt"]),async args=>{
    validArgs(args,["input","expectedAttempt"]);
    if(!Number.isInteger(args.expectedAttempt)||args.expectedAttempt<0||!args.input||typeof args.input!=="object"||Array.isArray(args.input))throw Error("Observations and expected attempt are required");
    return recordMission(dir,args.input,{expectedPolicyHash,expectedAttempt:args.expectedAttempt});
  }]);
  return tools;
}
