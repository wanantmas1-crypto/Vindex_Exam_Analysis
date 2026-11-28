import { PDFDocument, StandardFonts, rgb, PDFPage, PDFFont } from "pdf-lib";

export type ReportInput = {
  school: { name: string; motto?: string | null; address?: string | null; logoUrl?: string | null };
  exam: { name: string; termLabel: string; classLabel: string };
  learner: { name: string; admissionNo: string; assessmentNo?: string | null };
  classTeacher?: string | null;
  rows: { area: string; raw: string; max: string; pct: string; grade: string; desc: string; points: number; countsForTotal: boolean }[];
  totalPoints: number;
  maxPoints: number;
  subjectsGraded: number;
  countedSubjects: number;
  rank?: number | null;
  rankedCount?: number | null;
  teacherComment?: string | null;
  principalComment?: string | null;
  provisional?: boolean;
  generatedOn?: string;
  nextTermReportingDate?: string | null;
};

export type TermReportInput = {
  school: { name: string; motto?: string | null; address?: string | null; logoUrl?: string | null };
  termLabel: string;
  classLabel: string;
  learner: { name: string; admissionNo: string; assessmentNo?: string | null };
  classTeacher?: string | null;
  exams: { name: string; points: number | string; max: number | string; rank: number | string }[];
  totalPoints?: number | string;
  avgPoints?: number | string;
  teacherComment?: string | null;
  principalComment?: string | null;
  generatedOn?: string;
  nextTermReportingDate?: string | null;
};

const brand = rgb(0.192, 0.353, 0.396); // #315a65
const dark = rgb(0.1, 0.12, 0.16);
const muted = rgb(0.36, 0.41, 0.46);
const border = rgb(0.78, 0.82, 0.85);
const lightBg = rgb(0.957, 0.969, 0.973);
const headBg = rgb(0.918, 0.945, 0.969);

async function embedLogo(doc: PDFDocument, logoUrl?: string | null) {
  if (!logoUrl) return null;
  try {
    let bytes: Uint8Array; let type = "png";
    if (logoUrl.startsWith("data:")) {
      const m = logoUrl.match(/^data:(image\/[a-zA-Z+.-]+);base64,(.+)$/);
      if (!m) return null;
      type = m[1].includes("jpeg") || m[1].includes("jpg") ? "jpg" : "png";
      bytes = Uint8Array.from(Buffer.from(m[2], "base64"));
    } else if (/^https?:\/\//.test(logoUrl)) {
      const res = await fetch(logoUrl);
      if (!res.ok) return null;
      const ct = res.headers.get("content-type") || "";
      type = ct.includes("jpeg") || ct.includes("jpg") ? "jpg" : "png";
      bytes = new Uint8Array(await res.arrayBuffer());
    } else return null;
    return type === "jpg" ? await doc.embedJpg(bytes) : await doc.embedPng(bytes);
  } catch { return null; }
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number) {
  const words = String(text || " ").replace(/\r\n/g, "\n").split(/\s+/).filter(Boolean);
  const lines: string[] = []; let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(test, size) <= maxWidth) line = test;
    else { if (line) lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines.length ? lines : ["—"];
}

function drawCentered(page: PDFPage, text: string, y: number, font: PDFFont, size: number, color = dark) {
  const t = String(text ?? ""); const w = font.widthOfTextAtSize(t, size);
  page.drawText(t, { x: (page.getWidth() - w) / 2, y, size, font, color });
}

function addPage(doc: PDFDocument) { return doc.addPage([595.28, 841.89]); }

function drawPageFrame(page: PDFPage) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 28, y: 28, width: width - 56, height: height - 56, borderColor: rgb(0.15,0.15,0.15), borderWidth: 1.2 });
  page.drawRectangle({ x: 32, y: 32, width: width - 64, height: height - 64, borderColor: rgb(0.45,0.45,0.45), borderWidth: 0.5 });
}

function drawFooter(page: PDFPage, font: PDFFont, pageNum: number, total: number, generatedOn?: string, provisional?: boolean) {
  const { width } = page.getSize();
  page.drawLine({ start: { x: 40, y: 52 }, end: { x: width - 40, y: 52 }, thickness: 0.6, color: border });
  if (provisional) page.drawText("PROVISIONAL: some marks may be missing. Results may change.", { x: 40, y: 40, size: 7, font, color: muted });
  const right = `${generatedOn || ""}   Page ${pageNum} of ${total}`.trim();
  const rw = font.widthOfTextAtSize(right, 7.5);
  page.drawText(right, { x: width - 40 - rw, y: 40, size: 7.5, font, color: muted });
}

function drawHeader(page: PDFPage, font: PDFFont, bold: PDFFont, school: ReportInput["school"], title: string, subtitle: string, logo: any) {
  const { width, height } = page.getSize();
  let y = height - 46;
  // logo centered above name for closer parity
  if (logo) {
    const dims = logo.scaleToFit(44, 44);
    page.drawImage(logo, { x: (width - dims.width) / 2, y: y - 38, width: dims.width, height: dims.height });
    y -= 48;
  }
  drawCentered(page, school.name || "School", y, bold, 20, brand); y -= 14;
  const meta = [school.address, school.motto ? `"${school.motto}"` : null].filter(Boolean).join(" · ");
  if (meta) { drawCentered(page, meta.slice(0, 100), y, font, 8.5, muted); y -= 14; }
  y -= 2;
  // title box
  page.drawRectangle({ x: 40, y: y - 30, width: width - 80, height: 34, color: headBg, borderColor: brand, borderWidth: 1 });
  drawCentered(page, title, y - 10, bold, 12, rgb(0.09,0.2,0.3)); 
  drawCentered(page, subtitle, y - 23, bold, 10, rgb(0.09,0.2,0.3));
  y -= 44;
  return y;
}

function drawInfoGrid(page: PDFPage, font: PDFFont, bold: PDFFont, y: number, rows: [string,string,string,string][]) {
  const x = 40, w = 515, colW = [90, 167.5, 100, 157.5], rowH = 20;
  const h = rows.length * rowH;
  page.drawRectangle({ x, y: y - h, width: w, height: h, borderColor: border, borderWidth: 0.8 });
  rows.forEach((r, i) => {
    const ry = y - i * rowH;
    if (i > 0) page.drawLine({ start: { x, y: ry }, end: { x: x+w, y: ry }, thickness: 0.5, color: border });
    let cx = x;
    r.forEach((cell, ci) => {
      if (ci > 0) page.drawLine({ start: { x: cx, y: ry }, end: { x: cx, y: ry-rowH }, thickness: 0.5, color: border });
      const isLabel = ci % 2 === 0;
      page.drawText(String(cell || "—").slice(0, 36), { x: cx + 6, y: ry - 13, size: 8.5, font: isLabel ? bold : font, color: isLabel ? muted : dark });
      cx += colW[ci];
    });
  });
  return y - h - 10;
}

function drawPerformanceKey(page: PDFPage, font: PDFFont, bold: PDFFont, y: number) {
  const key = "EE1 90-100% (8) | EE2 75-89% (7) | ME1 58-74% (6) | ME2 41-57% (5) | AE1 31-40% (4) | AE2 21-30% (3) | BE1 11-20% (2) | BE2 1-10% (1)";
  page.drawRectangle({ x: 40, y: y - 18, width: 515, height: 20, color: lightBg, borderColor: border, borderWidth: 0.6 });
  page.drawText("Performance levels: ", { x: 46, y: y - 11, size: 7, font: bold, color: muted });
  page.drawText(key, { x: 120, y: y - 11, size: 6.5, font, color: muted });
  return y - 28;
}

export async function buildReportPdf(reports: ReportInput[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedLogo(doc, reports[0]?.school?.logoUrl);

  for (const r of reports) {
    let page = addPage(doc); drawPageFrame(page);
    let y = drawHeader(page, font, bold, r.school, "LEARNER PROGRESS REPORT", `${r.exam.name} — ${r.exam.termLabel}`, logo);
    if (r.nextTermReportingDate) { drawCentered(page, `Next term reporting date: ${r.nextTermReportingDate}`, y, font, 8.5, muted); y -= 14; }

    y = drawInfoGrid(page, font, bold, y, [
      ["Learner", r.learner.name, "Assessment No", r.learner.assessmentNo || r.learner.admissionNo],
      ["Admission No", r.learner.admissionNo, "Class", r.exam.classLabel],
      ["Class teacher", r.classTeacher || "—", "Exam", r.exam.name],
    ]);

    // results table
    const cols = [40, 250, 300, 350, 390, 555];
    const headers = ["Learning Area", "Score %", "Level", "Pts", "Performance"];
    const drawTableHead = () => {
      page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 18, color: headBg, borderColor: border, borderWidth: 0.6 });
      headers.forEach((h, i) => page.drawText(h, { x: cols[i] + 4, y: y + 1, size: 8.5, font: bold, color: rgb(0.1,0.2,0.3) }));
      y -= 20;
    };
    drawTableHead();

    for (const row of r.rows) {
      if (y < 150) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "LEARNER PROGRESS REPORT (cont.)", `${r.learner.name} · ${r.exam.classLabel}`, logo); drawTableHead(); }
      const name = row.area + (row.countsForTotal ? "" : " *");
      const vals = [name.slice(0, 34), row.pct, row.grade, String(row.points), row.desc.slice(0, 28)];
      // row bg for absent/missing subtle
      page.drawLine({ start: { x: 40, y: y - 5 }, end: { x: 555, y: y - 5 }, thickness: 0.4, color: border });
      vals.forEach((v, i) => page.drawText(String(v ?? "—"), { x: cols[i] + 4, y, size: 8.5, font: i===2 ? bold : font, color: dark }));
      y -= 16;
    }
    page.drawRectangle({ x: 40, y: y + 11, width: 515, height: (headers.length ? 0 : 0), borderColor: border, borderWidth: 0 }); // no-op

    // summary
    if (y < 170) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
    y -= 8;
    page.drawRectangle({ x: 40, y: y - 18, width: 515, height: 24, color: lightBg, borderColor: border, borderWidth: 0.8 });
    page.drawText(`Total points: ${r.totalPoints} / ${r.maxPoints}`, { x: 48, y: y - 10, size: 10, font: bold, color: brand });
    page.drawText(`(${r.subjectsGraded} of ${r.countedSubjects} learning areas marked)`, { x: 220, y: y - 10, size: 8.5, font, color: muted });
    const posText = r.rank != null ? `Position: ${r.rank}${r.rankedCount ? ` of ${r.rankedCount}` : ""}` : "Position: not available";
    const pw = font.widthOfTextAtSize(posText, 9);
    page.drawText(posText, { x: 555 - pw - 8, y: y - 10, size: 9, font, color: dark });
    y -= 30;
    if (r.rows.some(x => !x.countsForTotal)) { page.drawText("* Assessed at school level; not included in the total.", { x: 40, y, size: 7.5, font, color: muted }); y -= 14; }

    // comments
    const commentBox = (label: string, text: string) => {
      if (y < 120) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
      page.drawRectangle({ x: 40, y: y - 44, width: 515, height: 48, borderColor: border, borderWidth: 0.8 });
      page.drawRectangle({ x: 40, y: y - 12, width: 515, height: 16, color: headBg, borderColor: border, borderWidth: 0.8 });
      page.drawText(label, { x: 46, y: y - 8, size: 8.5, font: bold, color: muted });
      const lines = wrapText(text || " ", font, 9, 500).slice(0, 2);
      let ty = y - 26;
      for (const ln of lines) { page.drawText(ln, { x: 46, y: ty, size: 9, font, color: dark }); ty -= 12; }
      y -= 56;
    };
    commentBox("Class teacher's comment", r.teacherComment || " ");
    commentBox("Principal's comment", r.principalComment || " ");

    // signatures
    if (y < 90) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
    page.drawText("Class teacher's signature: __________________________", { x: 40, y, size: 9, font, color: dark });
    page.drawText("Principal's signature: __________________________", { x: 310, y, size: 9, font, color: dark });
    y -= 22;
    drawPerformanceKey(page, font, bold, y < 80 ? 80 : y);
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => { drawFooter(p, font, i + 1, pages.length, reports[0]?.generatedOn, reports[0]?.provisional); });
  return doc.save();
}

export async function buildTermReportPdf(reports: TermReportInput[]) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const logo = await embedLogo(doc, reports[0]?.school?.logoUrl);

  for (const r of reports) {
    let page = addPage(doc); drawPageFrame(page);
    let y = drawHeader(page, font, bold, r.school, "TERM LEARNER PROGRESS REPORT", `${r.termLabel} — ${r.classLabel}`, logo);
    if (r.nextTermReportingDate) { drawCentered(page, `Next term reporting date: ${r.nextTermReportingDate}`, y, font, 8.5, muted); y -= 14; }
    y = drawInfoGrid(page, font, bold, y, [
      ["Learner", r.learner.name, "Assessment No", r.learner.assessmentNo || r.learner.admissionNo],
      ["Admission No", r.learner.admissionNo, "Class", r.classLabel],
      ["Class teacher", r.classTeacher || "—", "Term", r.termLabel],
    ]);

    const cols = [40, 300, 370, 440, 555];
    const headers = ["Exam", "Points", "Max", "Rank", "Remarks"];
    page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 18, color: headBg, borderColor: border, borderWidth: 0.6 });
    headers.forEach((h, i) => page.drawText(h, { x: cols[i] + 4, y: y + 1, size: 8.5, font: bold, color: rgb(0.1,0.2,0.3) }));
    y -= 20;
    for (const ex of r.exams) {
      if (y < 150) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "TERM LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
      const vals = [ex.name, String(ex.points), String(ex.max), String(ex.rank), ""];
      vals.forEach((v, i) => page.drawText(String(v ?? "—").slice(0, 36), { x: cols[i] + 4, y, size: 8.5, font, color: dark }));
      page.drawLine({ start: { x: 40, y: y - 5 }, end: { x: 555, y: y - 5 }, thickness: 0.4, color: border });
      y -= 16;
    }

    if (y < 160) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "TERM LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
    y -= 8;
    page.drawRectangle({ x: 40, y: y - 18, width: 515, height: 24, color: lightBg, borderColor: border, borderWidth: 0.8 });
    page.drawText(`Total: ${r.totalPoints ?? "—"}  |  Average: ${r.avgPoints ?? "—"}`, { x: 48, y: y - 10, size: 10, font: bold, color: brand });
    y -= 32;

    const commentBox = (label: string, text: string) => {
      if (y < 120) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "TERM LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
      page.drawRectangle({ x: 40, y: y - 44, width: 515, height: 48, borderColor: border, borderWidth: 0.8 });
      page.drawRectangle({ x: 40, y: y - 12, width: 515, height: 16, color: headBg, borderColor: border, borderWidth: 0.8 });
      page.drawText(label, { x: 46, y: y - 8, size: 8.5, font: bold, color: muted });
      const lines = wrapText(text || " ", font, 9, 500).slice(0, 2);
      let ty = y - 26;
      for (const ln of lines) { page.drawText(ln, { x: 46, y: ty, size: 9, font, color: dark }); ty -= 12; }
      y -= 56;
    };
    commentBox("Class teacher's comment", r.teacherComment || " ");
    commentBox("Principal's comment", r.principalComment || " ");
    if (y < 90) { drawPerformanceKey(page, font, bold, 62); page = addPage(doc); drawPageFrame(page); y = drawHeader(page, font, bold, r.school, "TERM LEARNER PROGRESS REPORT (cont.)", r.learner.name, logo); }
    page.drawText("Class teacher's signature: __________________________", { x: 40, y, size: 9, font, color: dark });
    page.drawText("Principal's signature: __________________________", { x: 310, y, size: 9, font, color: dark });
    y -= 22;
    drawPerformanceKey(page, font, bold, y < 80 ? 80 : y);
  }

  const pages = doc.getPages();
  pages.forEach((p, i) => { drawFooter(p, font, i + 1, pages.length, reports[0]?.generatedOn); });
  return doc.save();
}
