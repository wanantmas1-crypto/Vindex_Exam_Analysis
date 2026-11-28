"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { areaImportRowSchema } from "@/lib/validators";
import { auditLog } from "@/lib/audit";

export type PreviewRow = { row:number; code:string; name:string; status:"ok"|"error"|"skip"; message?:string };
export type ImportState = { imported:number; skipped:number; failed:number; errors:{row:number;message:string}[]; done:boolean; dryRun:boolean; reportCsv?:string; previewRows?:PreviewRow[] };

export async function importAreasAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { imported:0,skipped:0,failed:0,errors:[{row:0,message:"Unauthorized"}],done:true,dryRun:false };
  const file=formData.get("file") as File|null; const csv=String(formData.get("csv")||""); const dryRun=String(formData.get("intent")||"")==="preview"; const duplicateStrategy=String(formData.get("duplicateStrategy")||"update")==="skip"?"skip":"update";
  const {rows,errors}=await parseImportFile(file,csv); let imported=0,skipped=0; const rowErrors=[...errors]; const previewRows:PreviewRow[]=[];
  for(let i=0;i<rows.length;i++){ const r=rows[i]; const rowNum=i+2; const code=asString(r,"code").toUpperCase(); const name=asString(r,"name"); const parsed=areaImportRowSchema.safeParse({code,name});
    if(!parsed.success){ rowErrors.push({row:rowNum,message:parsed.error.issues.map(x=>x.message).join("; ")}); previewRows.push({row:rowNum,code,name,status:"error",message:parsed.error.issues.map(x=>x.message).join("; ")}); continue; }
    (r as any).__parsed=parsed.data; previewRows.push({row:rowNum,code:parsed.data.code,name:parsed.data.name,status:"ok"});
  }
  for(let i=0;i<rows.length;i++){ const r=rows[i]; const p=(r as any).__parsed; if(!p) continue; const rowNum=i+2;
    try{ const existing=await db.learningArea.findUnique({where:{schoolId_code:{schoolId:session.schoolId,code:p.code}}});
      if(existing && duplicateStrategy==="skip"){ skipped++; const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="skip"; pr.message="Duplicate skipped";} continue; }
      if(!dryRun) await db.learningArea.upsert({ where:{schoolId_code:{schoolId:session.schoolId,code:p.code}}, update:{name:p.name}, create:{schoolId:session.schoolId,code:p.code,name:p.name} });
      imported++;
    } catch(e:any){ rowErrors.push({row:rowNum,message:e.message||"Database error"}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=e.message||"Database error";} }
  }
  if(!dryRun) await auditLog({ schoolId: session.schoolId, userId: session.id, action:"import.areas", detail:`imported=${imported} skipped=${skipped} errors=${rowErrors.length}` });
  return { imported,skipped,failed:rowErrors.length,errors:rowErrors.slice(0,100),done:true,dryRun,reportCsv:"row,message\n"+rowErrors.map(e=>`${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n"), previewRows: previewRows.slice(0,50) };
}
