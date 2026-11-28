import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { gradeScore, DEFAULT_BANDS } from "./cbe/grading";

type ReportInput = {
  school: { name: string; motto?: string | null; address?: string | null };
  exam: { name: string; termLabel: string; classLabel: string };
  learner: { name: string; admissionNo: string };
  rows: { area: string; raw: string; max: string; pct: string; grade: string; desc: string; points: number }[];
  totalPoints: number;
  maxPoints: number;
  teacherComment?: string | null;
  principalComment?: string | null;
};

export async function buildReportPdf(reports: ReportInput[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const brand = rgb(0.192, 0.353, 0.396); // #315a65

  for (const r of reports) {
    let page = doc.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();
    let y = height - 48;
    const draw = (text: string, x: number, size = 10, f = font, color = rgb(0.1,0.12,0.16)) => {
      page.drawText(String(text ?? ""), { x, y, size, font: f, color });
    };
    const center = (text: string, size = 10, f = font, color = rgb(0.1,0.12,0.16)) => {
      const t = String(text ?? "");
      const w = f.widthOfTextAtSize(t, size);
      page.drawText(t, { x: (width - w) / 2, y, size, font: f, color });
    };

    center(r.school.name, 18, bold, brand); y -= 18;
    if (r.school.motto || r.school.address) { center([r.school.motto, r.school.address].filter(Boolean).join(" · "), 9, font, rgb(0.4,0.45,0.5)); y -= 14; }
    center(`${r.exam.name} — Report Card`, 12, bold); y -= 14;
    center(`${r.exam.termLabel} · ${r.exam.classLabel}`, 9, font, rgb(0.4,0.45,0.5)); y -= 20;

    draw(`Learner: ${r.learner.name}`, 40, 10, bold); draw(`Admission: ${r.learner.admissionNo}`, 340, 10); y -= 20;

    // table header
    const cols = [40, 210, 270, 320, 370, 420, 555];
    const headers = ["Learning Area", "Raw", "%", "Grade", "Pts", "Descriptor"];
    page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 16, color: rgb(0.957,0.969,0.973) });
    [headers[0], headers[1], headers[2], headers[3], headers[4], headers[5]].forEach((h, i) => {
      page.drawText(h, { x: cols[i] + 2, y, size: 8.5, font: bold, color: rgb(0.2,0.25,0.3) });
    });
    y -= 18;

    for (const row of r.rows) {
      if (y < 100) { page = doc.addPage([595.28, 841.89]); y = height - 48; }
      const vals = [row.area.slice(0, 28), `${row.raw}/${row.max}`, row.pct, row.grade, String(row.points), row.desc.slice(0, 28)];
      vals.forEach((v, i) => page.drawText(String(v), { x: cols[i] + 2, y, size: 8.5, font, color: rgb(0.15,0.18,0.22) }));
      y -= 14;
      page.drawLine({ start: { x: 40, y: y + 10 }, end: { x: 555, y: y + 10 }, thickness: 0.5, color: rgb(0.88,0.9,0.92) });
    }

    y -= 8;
    draw(`Total Points: ${r.totalPoints} / ${r.maxPoints}`, 40, 10, bold); y -= 24;
    draw("Teacher Comment:", 40, 9, bold, rgb(0.35,0.4,0.45)); y -= 12;
    draw((r.teacherComment || "—").slice(0, 90), 40, 9); y -= 18;
    draw("Principal Comment:", 40, 9, bold, rgb(0.35,0.4,0.45)); y -= 12;
    draw((r.principalComment || "—").slice(0, 90), 40, 9);
  }

  return doc.save();
}
