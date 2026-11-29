import {inspectNative} from "./native.js";
import {fuseEvidence} from "./fusion.js";
export async function nativeEvidence(path,{required=["format","architecture","sections"]}={}){
  const report=await inspectNative(path),sha=report.artifactSha256,observations=[];
  const put=(claim,value)=>observations.push({id:"native:"+claim,claim,provider:report.provider,source:"sha256:"+sha,artifactSha256:sha,...(value===undefined?{status:"unknown"}:{status:"observed",value})});
  put("format",report.format);
  put("file.sizeBytes",report.fileSizeBytes);
  const arch=r=>({bits:r.bits,machine:r.machine??r.cpuType,...(r.cpuSubtype===undefined?{}:{subtype:r.cpuSubtype})});
  const sections=r=>r.format==="ELF"&&r.sectionTable==="absent"?undefined:r.segments?r.segments.flatMap(s=>s.sections.map(x=>({segment:x.segment,name:x.name,sizeBytes:x.sizeBytes,fileBacked:x.fileBacked}))):r.sections?.map(x=>({name:x.name,sizeBytes:x.sizeBytes??String(x.virtualSizeBytes),fileBacked:x.fileBacked}));
  // Keep individual evidence values within the fusion engine's bounded JSON schema.
  const bounded=value=>value!==undefined&&JSON.stringify(value).length<=256000&&(!Array.isArray(value)||value.length<=1000)?value:undefined;
  if(report.slices){
    put("architecture",report.slices.map(s=>arch(s.report)));
    const values=report.slices.map(s=>({architecture:arch(s.report),sections:bounded(sections(s.report))}));
    put("sections",values.every(x=>x.sections!==undefined)?bounded(values):undefined);
    put("libraries",undefined);
  }else{
    put("architecture",arch(report));
    put("sections",bounded(sections(report)));
    put("libraries",report.format==="Mach-O"?bounded(report.libraries.map(l=>l.name)):undefined);
  }
  if(report.format==="PE")put("pe.clrDirectoryPresent",report.clrDirectoryPresent);
  const document={schemaVersion:1,artifactSha256:sha,required,observations};
  return {document,fusion:fuseEvidence(document),scope:"local static parser observations from the same bytes; unknown claims and unsupported tables are not invented"};
}
