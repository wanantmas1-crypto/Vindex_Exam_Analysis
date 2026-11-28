"use server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { parseImportFile, asString } from "@/lib/import-utils";
import { enrolmentImportRowSchema } from "@/lib/validators";
import { auditLog } from "@/lib/audit";

export type PreviewRow = { row:number; admissionNo:string; year:string; grade:string; stream:string; status:"ok"|"error"|"skip"; message?:string };
export type ImportState = { imported:number; skipped:number; failed:number; errors:{row:number;message:string}[]; done:boolean; dryRun:boolean; reportCsv?:string; previewRows?:PreviewRow[] };

export async function importEnrolmentsAction(_prev: ImportState, formData: FormData): Promise<ImportState> {
  const session = await getSession();
  if (!session || session.role !== "admin") return { imported:0,skipped:0,failed:0,errors:[{row:0,message:"Unauthorized"}],done:true,dryRun:false };
  const file=formData.get("file") as File|null; const csv=String(formData.get("csv")||""); const dryRun=String(formData.get("intent")||"")==="preview"; const duplicateStrategy=String(formData.get("duplicateStrategy")||"skip")==="update"?"update":"skip";
  const {rows,errors}=await parseImportFile(file,csv); let imported=0,skipped=0; const rowErrors=[...errors]; const previewRows:PreviewRow[]=[];
  for(let i=0;i<rows.length;i++){ const r=rows[i]; const rowNum=i+2; const admissionNo=asString(r,"admissionNo","admissionno","admission_no","admno"); const year=asString(r,"year","academicyear"); const grade=asString(r,"grade"); const stream=asString(r,"stream").toUpperCase();
    const parsed=enrolmentImportRowSchema.safeParse({admissionNo,year,grade,stream});
    if(!parsed.success){ rowErrors.push({row:rowNum,message:parsed.error.issues.map(x=>x.message).join("; ")}); previewRows.push({row:rowNum,admissionNo,year,grade,stream,status:"error",message:parsed.error.issues.map(x=>x.message).join("; ")}); continue; }
    (r as any).__parsed=parsed.data; previewRows.push({row:rowNum,admissionNo:parsed.data.admissionNo,year:String(parsed.data.year),grade:String(parsed.data.grade),stream:parsed.data.stream,status:"ok"});
  }
  for(let i=0;i<rows.length;i++){ const r=rows[i]; const p=(r as any).__parsed; if(!p) continue; const rowNum=i+2;
    try{
      const learner=await db.learner.findFirst({ where:{ schoolId: session.schoolId, admissionNo: p.admissionNo } });
      if(!learner){ rowErrors.push({row:rowNum,message:`Learner ${p.admissionNo} not found`}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message="Learner not found";} continue; }
      const yearRec=await db.academicYear.findFirst({ where:{ schoolId: session.schoolId, year: p.year } });
      if(!yearRec){ rowErrors.push({row:rowNum,message:`Academic year ${p.year} not found`}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message="Year not found";} continue; }
      const cls=await db.classGroup.findFirst({ where:{ schoolId: session.schoolId, academicYearId: yearRec.id, grade: p.grade, stream: p.stream } });
      if(!cls){ rowErrors.push({row:rowNum,message:`Class G${p.grade}${p.stream} ${p.year} not found`}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message="Class not found";} continue; }
      const existing=await db.enrolment.findUnique({ where:{ learnerId_classGroupId:{ learnerId: learner.id, classGroupId: cls.id } } });
      if(existing && duplicateStrategy==="skip"){ skipped++; const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="skip"; pr.message="Already enrolled";} continue; }
      if(!dryRun) await db.enrolment.upsert({ where:{ learnerId_classGroupId:{ learnerId: learner.id, classGroupId: cls.id } }, update:{}, create:{ learnerId: learner.id, classGroupId: cls.id } });
      imported++;
    } catch(e:any){ rowErrors.push({row:rowNum,message:e.message||"Database error"}); const pr=previewRows.find(x=>x.row===rowNum); if(pr){pr.status="error"; pr.message=e.message||"Database error";} }
  }
  if(!dryRun) await auditLog({ schoolId: session.schoolId, userId: session.id, action:"import.enrolments", detail:`imported=${imported} skipped=${skipped} errors=${rowErrors.length}` });
  return { imported,skipped,failed:rowErrors.length,errors:rowErrors.slice(0,100),done:true,dryRun,reportCsv:"row,message\n"+rowErrors.map(e=>`${e.row},"${String(e.message).replace(/"/g,'""')}"`).join("\n"), previewRows: previewRows.slice(0,50) };
}
