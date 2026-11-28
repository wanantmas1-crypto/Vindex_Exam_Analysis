import { PDFDocument, StandardFonts, rgb, PDFPage, PDFFont } from "pdf-lib";

type ReportInput = {
  school: { name: string; motto?: string | null; address?: string | null; logoUrl?: string | null };
  exam: { name: string; termLabel: string; classLabel: string };
  learner: { name: string; admissionNo: string };
  rows: { area: string; raw: string; max: string; pct: string; grade: string; desc: string; points: number }[];
  totalPoints: number;
  maxPoints: number;
  teacherComment?: string | null;
  principalComment?: string | null;
};

type TermReportInput = {
  school: { name: string; motto?: string | null; address?: string | null; logoUrl?: string | null };
  termLabel: string;
  classLabel: string;
  learner: { name: string; admissionNo: string };
  exams: { name: string; points: number | string; max: number | string; rank: number | string }[];
};

const brand = rgb(0.192, 0.353, 0.396); // #315a65
const dark = rgb(0.12, 0.16, 0.2);
const muted = rgb(0.42, 0.47, 0.52);
const border = rgb(0.86, 0.89, 0.91);
const lightBg = rgb(0.957, 0.969, 0.973);

async function embedLogo(doc: PDFDocument, logoUrl?: string | null) {
  if (!logoUrl) return null;
  try {
    let bytes: Uint8Array;
    let type = "png";
    if (logoUrl.startsWith("data:")) {
      const m = logoUrl.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
      if (!m) return null;
      type = m[1].includes("jpeg") || m[1].includes("jpg") ? "jpg" : "png";
      bytes = Uint8Array.from(Buffer.from(m[2], "base64"));
    } else if (logoUrl.startsWith("http://") || logoUrl.startsWith("https://")) {
      const res = await fetch(logoUrl);
      if (!res.ok) return null;
      const ct = res.headers.get("content-type") || "";
      type = ct.includes("jpeg") || ct.includes("jpg") ? "jpg" : "png";
      bytes = new Uint8Array(await res.arrayBuffer());
    } else {
      return null;
    }
    return type === "jpg" ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  } catch {
    return null;
  }
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test;
    else { if (line) lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

function drawCentered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = dark) {
  const t = String(text ?? "");
  const w = font.widthOfTextAtSize(t, size);
  page.drawText(t, { x: (page.getWidth() - w) / 2, y, size, font, color });
}

function addPage(doc: PDFDocument) {
  const page = doc.addPage([595.28, 841.89]);
  return page;
}

function drawFooter(page: PDFPage, font: PDFFont, pageNum: number, total: number) {
  const text = `Page ${pageNum} of ${total} · Vindex Exam Analysis`;
  const size = 8;
  const w = font.widthOfTextAtSize(text, size);
  page.drawText(text, { x: (page.getWidth() - w) / 2, y: 24, size, font, color: muted });
}

function drawHeader(page: PDFPage, font: PDFFont, bold: PDFFont, school: ReportInput["school"], title: string, subtitle: string, logo: any) {
  const { width, height } = page.getSize();
  let y = height - 42;
  if (logo) {
    const dims = logo.scaleToFit(48, 48);
    page.drawImage(logo, { x: 40, y: y - 36, width: dims.width, height: dims.height });
  }
  const textX = logo ? 96 : 40;
  page.drawText(school.name || "School", { x: textX, y, size: 18, font: bold, color: brand }); y -= 16;
  const meta = [school.motto, school.address].filter(Boolean).join(" · ");
  if (meta) { page.drawText(meta.slice(0, 90), { x: textX, y, size: 9, font, color: muted }); y -= 14; }
  y -= 4;
  page.drawLine({ start: { x: 40, y }, end: { x: width - 40, y }, thickness: 1.2, color: brand }); y -= 20;
  drawCentered(page, title, y, bold, 14, dark); y -= 16;
  drawCentered(page, subtitle, y, font, 9, muted); y -= 18;
  return y;
}

export async function buildReportPdf(reports: ReportInput[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedLogo(doc, reports[0]?.school?.logoUrl);

  for (const r of reports) {
    let page = addPage(doc);
    let y = drawHeader(page, font, bold, r.school, `${r.exam.name} — Learner Report Card`, `${r.exam.termLabel} · ${r.exam.classLabel}`, logo);

    // learner info box
    page.drawRectangle({ x: 40, y: y - 24, width: 515, height: 28, color: lightBg, borderColor: border, borderWidth: 0.5 });
    page.drawText(`Learner: ${r.learner.name}`, { x: 48, y: y - 8, size: 10, font: bold, color: dark });
    page.drawText(`Admission No: ${r.learner.admissionNo}`, { x: 340, y: y - 8, size: 10, font, color: dark });
    y -= 40;

    const cols = [40, 230, 290, 335, 380, 420];
    const headers = ["Learning Area", "Raw/Max", "%", "Grade", "Pts", "Descriptor"];
    page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 18, color: brand });
    headers.forEach((h, i) => page.drawText(h, { x: cols[i] + 4, y: y + 1, size: 8.5, font: bold, color: rgb(1,1,1) }));
    y -= 20;

    for (const row of r.rows) {
      if (y < 120) {
        page = addPage(doc);
        y = drawHeader(page, font, bold, r.school, `${r.exam.name} — Learner Report Card (cont.)`, `${r.learner.name} · ${r.exam.classLabel}`, logo);
        page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 18, color: brand });
        headers.forEach((h, i) => page.drawText(h, { x: cols[i] + 4, y: y + 1, size: 8.5, font: bold, color: rgb(1,1,1) }));
        y -= 20;
      }
      const vals = [row.area.slice(0, 30), `${row.raw}/${row.max}`, row.pct, row.grade, String(row.points), row.desc.slice(0, 24)];
      vals.forEach((v, i) => page.drawText(String(v), { x: cols[i] + 4, y, size: 8.5, font, color: dark }));
      page.drawLine({ start: { x: 40, y: y - 5 }, end: { x: 555, y: y - 5 }, thickness: 0.5, color: border });
      y -= 16;
    }

    // summary
    if (y < 140) { page = addPage(doc); y = drawHeader(page, font, bold, r.school, `${r.exam.name} — Learner Report Card (cont.)`, r.learner.name, logo); }
    y -= 6;
    page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 20, color: lightBg, borderColor: border, borderWidth: 0.5 });
    page.drawText(`Total Points: ${r.totalPoints} / ${r.maxPoints}`, { x: 48, y: y + 1, size: 10, font: bold, color: brand });
    y -= 30;

    const commentBlock = (label: string, text: string) => {
      if (y < 90) { page = addPage(doc); y = drawHeader(page, font, bold, r.school, `${r.exam.name} — Learner Report Card (cont.)`, r.learner.name, logo); }
      page.drawText(label, { x: 40, y, size: 9, font: bold, color: muted }); y -= 13;
      const lines = wrapText(text || "—", font, 9, 515).slice(0, 4);
      for (const line of lines) { page.drawText(line, { x: 40, y, size: 9, font, color: dark }); y -= 12; }
      y -= 6;
    };
    commentBlock("Class Teacher Comment:", r.teacherComment || "—");
    commentBlock("Principal Comment:", r.principalComment || "—");
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => drawFooter(p, font, i + 1, pages.length));
  return doc.save();
}

export async function buildTermReportPdf(reports: TermReportInput[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedLogo(doc, reports[0]?.school?.logoUrl);

  for (const r of reports) {
    let page = addPage(doc);
    let y = drawHeader(page, font, bold, r.school, `Term Report Card — ${r.termLabel}`, r.classLabel, logo);

    page.drawRectangle({ x: 40, y: y - 24, width: 515, height: 28, color: lightBg, borderColor: border, borderWidth: 0.5 });
    page.drawText(`Learner: ${r.learner.name}`, { x: 48, y: y - 8, size: 10, font: bold, color: dark });
    page.drawText(`Admission No: ${r.learner.admissionNo}`, { x: 340, y: y - 8, size: 10, font, color: dark });
    y -= 40;

    const cols = [40, 300, 380, 460];
    const headers = ["Exam", "Points", "Max Points", "Rank"];
    page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 18, color: brand });
    headers.forEach((h, i) => page.drawText(h, { x: cols[i] + 4, y: y + 1, size: 9, font: bold, color: rgb(1,1,1) }));
    y -= 20;

    for (const ex of r.exams) {
      if (y < 100) { page = addPage(doc); y = drawHeader(page, font, bold, r.school, `Term Report Card (cont.) — ${r.termLabel}`, r.learner.name, logo); }
      const vals = [ex.name, String(ex.points), String(ex.max), String(ex.rank)];
      vals.forEach((v, i) => page.drawText(String(v).slice(0, 40), { x: cols[i] + 4, y, size: 9, font, color: dark }));
      page.drawLine({ start: { x: 40, y: y - 5 }, end: { x: 555, y: y - 5 }, thickness: 0.5, color: border });
      y -= 16;
    }
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => drawFooter(p, font, i + 1, pages.length));
  return doc.save();
}
