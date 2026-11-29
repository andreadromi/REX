import {inspectElfDependencies} from "./elf-dependencies.js";
import {fuseEvidence} from "./fusion.js";
export async function elfDependencyEvidence(path,{required=["libraries","elf.dynamicTable"]}={}){
  const report=await inspectElfDependencies(path),sha=report.artifactSha256,observations=[];
  const put=(claim,value)=>observations.push({id:"elf-dependencies:"+claim,claim,provider:report.provider,source:"sha256:"+sha,artifactSha256:sha,...(value===undefined?{status:"unknown"}:{status:"observed",value})});
  put("elf.dynamicTable",report.dynamicTable);
  put("libraries",report.dynamicTable==="present"?[...new Set(report.needed)].sort():undefined);
  put("elf.soname",report.dynamicTable==="present"?report.soname:undefined);
  const document={schemaVersion:1,artifactSha256:sha,required,observations};
  return {report,document,fusion:fuseEvidence(document),scope:"direct declared library names only; absent dynamic table leaves libraries unresolved; no resolved files, transitive or runtime dependencies"};
}
