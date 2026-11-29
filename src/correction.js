import {verifyContract} from "./contract.js";
import {visualDiagnostics} from "./visual-diagnostics.js";

export function correctionPlan(reference,previous,target,{limit=20}={}){
  if(!Number.isInteger(limit)||limit<1||limit>100)throw RangeError("Invalid task limit");
  const old=previous===null||previous===undefined?null:verifyContract(reference,previous);
  const now=verifyContract(reference,target),key=c=>JSON.stringify([c.scenario,c.modality]);
  const before=new Map((old?.checks??[]).map(c=>[key(c),c]));
  const changes={fixed:[],regressed:[],obscured:[],unresolved:[]},tasks=[];
  const counts=r=>{
    if(!r)return null;
    if(Array.isArray(r.differences))return r.differences.length;
    if(Array.isArray(r.issues))return r.issues.length;
    if(Array.isArray(r.checks))return r.checks.filter(c=>c.status!=="pass").length;
    if(Number.isFinite(r.changedRatio))return r.changedRatio;
    return null;
  };
  for(const c of now.checks){
    const p=before.get(key(c)),identity={scenario:c.scenario,modality:c.modality};
    if(c.status==="pass"){if(p&&p.status!=="pass")changes.fixed.push(identity);continue;}
    const missing=c.status==="missing",referenceIssue=c.status==="unresolved_reference";
    const pCount=counts(p?.report),cCount=counts(c.report);
    const oldIO=c.modality==="io"?new Map((p?.report?.checks??[]).map(x=>[x.id,x.status])):null;
    const newIO=oldIO?c.report?.checks??[]:[];
    const ioRegression=newIO.some(x=>oldIO.get(x.id)==="pass"&&x.status==="output_mismatch");
    const ioMissing=newIO.some(x=>["missing","unknown","input_mismatch"].includes(x.status));
    const regression=ioRegression||(!missing&&!ioMissing&&(p?.status==="pass"||p?.status==="fail"&&c.status==="fail"&&pCount!==null&&cCount!==null&&cCount>pCount));
    const obscured=missing&&p&&(p.status==="pass"||p.status==="fail")||newIO.some(x=>["pass","output_mismatch"].includes(oldIO.get(x.id))&&["missing","unknown","input_mismatch"].includes(x.status));
    if(regression)changes.regressed.push(identity);
    if(obscured)changes.obscured.push(identity);
    changes.unresolved.push({...identity,status:c.status});
    const priority=referenceIssue?0:missing||ioMissing?1:regression?2:3;
    const a=reference.scenarios.find(s=>s.id===c.scenario)?.observations,b=target.scenarios.find(s=>s.id===c.scenario)?.observations;
    const pixelSnapshot=(o)=>{const v=o?.snapshot?.states?.[0]?.viewport,p=o?.pixels;return v&&p&&v.width===p.width&&v.height===p.height?o.snapshot:undefined;};
    const pixelDetail=c.modality==="pixels"&&c.report?visualDiagnostics(pixelSnapshot(a),pixelSnapshot(b),c.report):null;
    const motionDetail=c.modality==="motion"&&c.report?{referenceDurationMs:c.report.referenceDurationMs,targetDurationMs:c.report.targetDurationMs,maxValueDifference:c.report.maxValueDifference,rmsValueDifference:c.report.rmsValueDifference}:null;
    tasks.push({...identity,priority,status:c.status,regression:!!regression,action:referenceIssue?"Resolve the approved reference evidence; do not invent a baseline":missing||ioMissing?"Collect required target evidence before judging parity":regression?"Restore previously passing behavior or reduce measured regression, then recapture":"Reconcile measured discrepancy and recapture",details:pixelDetail??motionDetail??c.report?.differences?.slice(0,3)??c.report?.issues?.slice(0,3)??c.report?.checks?.filter(x=>x.status!=="pass").slice(0,3)??null});
  }
  const oldExtra=new Set(old?.unexpectedScenarios??[]);
  for(const scenario of now.unexpectedScenarios)tasks.push({scenario,modality:null,priority:old&&!oldExtra.has(scenario)?2:3,status:"unexpected",regression:!!old&&!oldExtra.has(scenario),action:"Investigate unexpected scenario within approved scope"});
  tasks.sort((a,b)=>a.priority-b.priority||(a.scenario<b.scenario?-1:a.scenario>b.scenario?1:0)||((a.modality??"")<(b.modality??"")?-1:(a.modality??"")>(b.modality??"")?1:0));
  return {pass:now.pass,decision:now.pass?"complete_within_contract":tasks[0]?.priority<=1?"collect_evidence":tasks[0]?.priority===2?"repair_regression":"correct",coverage:now.coverage,changes,remaining:tasks.length,tasks:tasks.slice(0,limit),scope:"supplied contract observations only; no source edits, execution or capture authentication"};
}
