// Validate the small JSON Schema subset used by REX's published tool definitions.
// Nested domain objects are validated by their respective engines.
const own=(o,k)=>Object.hasOwn(o,k);
const object=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const matches=(v,t)=>t==="object"?object(v):t==="array"?Array.isArray(v):t==="null"?v===null:t==="integer"?Number.isSafeInteger(v):t==="number"?typeof v==="number"&&Number.isFinite(v):t==="string"?typeof v==="string":t==="boolean"?typeof v==="boolean":false;
export function validateToolArguments(schema,args){
  if(!object(schema)||schema.type!=="object"||!object(schema.properties)||!Array.isArray(schema.required)||schema.additionalProperties!==false)throw Error("Invalid tool schema");
  if(!object(args))throw Error("Tool arguments must be an object");
  for(const key of schema.required)if(!own(args,key))throw Error("Missing required tool argument: "+key);
  for(const key of Object.keys(args)){
    if(!own(schema.properties,key))throw Error("Unexpected tool argument: "+key);
    const s=schema.properties[key],v=args[key],types=Array.isArray(s.type)?s.type:[s.type];
    if(!types.some(t=>matches(v,t)))throw Error("Invalid tool argument type: "+key);
    if(typeof v==="number"&&(s.minimum!==undefined&&v<s.minimum||s.maximum!==undefined&&v>s.maximum))throw Error("Tool argument out of range: "+key);
    if(typeof v==="string"&&s.pattern!==undefined&&!new RegExp(s.pattern).test(v))throw Error("Invalid tool argument pattern: "+key);
  }
  return args;
}
export async function invokeTool(definitions,params){
  try{
    const def=definitions.find(d=>d[0]===params?.name);if(!def)throw Error("Unknown tool");
    const passthrough=def.length>4&&def[4]?.passthrough;
    const args=passthrough?(params.arguments??{}):validateToolArguments(def[2],params.arguments===undefined?{}:params.arguments);
    const result=await def[3](args);
    if(def[4]?.mcpResult)return result;
    return {content:[{type:"text",text:JSON.stringify(result)}]};
  }catch(error){return {isError:true,content:[{type:"text",text:error instanceof Error?error.message:"Tool execution failed"}]};}
}
