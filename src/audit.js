export function auditResults(required, reports){
  if(!Array.isArray(required)||!required.length||new Set(required).size!==required.length||!required.every(x=>["snapshot","pixels","motion","behavior","evidence"].includes(x)))throw TypeError("Invalid required modalities");
  if(!reports||typeof reports!=="object")throw TypeError("Invalid reports");
  const checks=required.map(name=>({name,status:!Object.prototype.hasOwnProperty.call(reports,name)?"missing":reports[name]?.pass===true?"pass":"fail"}));
  return {pass:checks.every(c=>c.status==="pass"),checks,scope:"required, supplied evidence modalities only"};
}
