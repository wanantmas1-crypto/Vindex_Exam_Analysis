import { NextResponse } from "next/server";
import { apiError } from "@/lib/api-auth";
import * as XLSX from "xlsx";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getSession();
  if (!session) return apiError(401, "Unauthorized", "UNAUTHORIZED");
  if (session.role !== "admin") return apiError(403, "Forbidden", "FORBIDDEN");
  const format = new URL(req.url).searchParams.get("format") || "xlsx";
  const guardians = await db.guardian.findMany({ where: { schoolId: session.schoolId }, orderBy: { name: "asc" }, take: 5000 });
  const rows = guardians.map((g) => ({ name: g.name, phone: g.phone, email: g.email || "" }));
  if (format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(rows));
    return new NextResponse(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="guardians-export.csv"' } });
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Guardians");
  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, { headers: { "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": 'attachment; filename="guardians-export.xlsx"' } });
}
