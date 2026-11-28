import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import * as XLSX from "xlsx";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  const format = new URL(req.url).searchParams.get("format") || "xlsx";
  const rows = [
    { admissionNo: "ADM001", surname: "Doe", firstName: "Jane", lastName: "", gender: "F", dateOfBirth: "2015-03-10", grade: "7", stream: "East" },
    { admissionNo: "ADM002", surname: "Smith", firstName: "John", lastName: "", gender: "M", dateOfBirth: "2014-11-02", grade: "7", stream: "East" },
  ];
  if (format === "csv") {
    const ws = XLSX.utils.json_to_sheet(rows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="learners-template.csv"' } });
  }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Learners");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="learners-template.xlsx"' } });
}
