"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { classImportRowSchema } from "@/lib/validators";
import { auditLog } from "@/lib/audit";

export type PreviewRow = { row:number; year:string; grade:string; stream:string; status:"ok"|"error"|"skip"; message?:string };
export type ImportState = { imported:number; skipped:number; failed:number; errors:{row:number;message:string}[]; done:boolean; dryRun:boolean; reportCsv?:string; previewRows?:PreviewRow[] };

export async function importClassesAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { imported:0,skipped:0,failed:0,errors:[{row:0,message:"Unauthorized"}],done:true,dryRun:false };
  const file = formData.get("file") as File | null; const csv = String(formData.get("csv")||"");
  const dryRun = String(formData.get("intent")||"")==="preview"; const duplicateStrategy = String(formData.get("duplicateStrategy")||"update")==="skip"?"skip":"update";
  const { rows, errors } = await parseImportFile(file,csv);
  let imported=0, skipped=0; const rowErrors=[...errors]; const previewRows:PreviewRow[]=[];
  for (let i=0;i<rows.length;i++){ const r=rows[i]; const rowNum=i+2; const year=asString(r,"year","academicyear"); const grade=asString(r,"grade"); const stream=asString(r,"stream").toUpperCase();
    const parsed=classImportRowSchema.safeParse({year,grade,stream});
    if(!parsed.success){ rowErrors.push({row:rowNum,message:parsed.error.issues.map(x=>x.message).join("; ")}); previewRows.push({row:rowNum,year,grade,stream,status:"error",message:parsed.error.issues.map(x=>x.message).join("; ")}); continue; }
    (r as any).__parsed=parsed.data; previewRows.push({row:rowNum,year:String(parsed.data.year),grade:String(parsed.data.grade),stream:parsed.data.stream,status:"ok"});
  }
  for (let i=0;i<rows.length;i++){ const r=rows[i]; const p=(r as any).__parsed; if(!p) continue; const rowNum=i+2;
    try{
      const yearRec = await db.academicYear.findFirst({ where: { schoolId: session.schoolId, year: p.year } });
      if(!yearRec){ rowErrors.push({row:rowNum,message:`Academic year ${p.year} not found`}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=`Year ${p.year} not found`; } continue; }
      const existing = await db.classGroup.findUnique({ where: { schoolId_academicYearId_grade_stream: { schoolId: session.schoolId, academicYearId: yearRec.id, grade: p.grade, stream: p.stream } } });
      if(existing && duplicateStrategy==="skip"){ skipped++; const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="skip"; pr.message="Duplicate skipped";} continue; }
      if(!dryRun) await db.classGroup.upsert({ where: { schoolId_academicYearId_grade_stream: { schoolId: session.schoolId, academicYearId: yearRec.id, grade: p.grade, stream: p.stream } }, update: {}, create: { schoolId: session.schoolId, academicYearId: yearRec.id, grade: p.grade, stream: p.stream } });
      imported++;
    } catch(e:any){ rowErrors.push({row:rowNum,message:e.message||"Database error"}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=e.message||"Database error";} }
  }
  if(!dryRun) await auditLog({ schoolId: session.schoolId, userId: session.id, action:"import.classes", detail:`imported=${imported} skipped=${skipped} errors=${rowErrors.length}` });
  return { imported,skipped,failed:rowErrors.length,errors:rowErrors.slice(0,100),done:true,dryRun,reportCsv:"row,message\n"+rowErrors.map(e=>`${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n"), previewRows: previewRows.slice(0,50) };
}
