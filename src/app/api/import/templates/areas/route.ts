import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import * as XLSX from "xlsx";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const format = new URL(req.url).searchParams.get("format") || "xlsx";
  const rows = [
    { code: "MATH", name: "Mathematics" },
    { code: "ENG", name: "English" },
    { code: "KISW", name: "Kiswahili" },
  ];
  if (format === "csv") return new NextResponse(XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows)), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="learning-areas-template.csv"' } });
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "LearningAreas");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="learning-areas-template.xlsx"' } });
}
