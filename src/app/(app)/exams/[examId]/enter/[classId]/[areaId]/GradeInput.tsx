"use client";
import { useState } from "react";
import { gradeScore } from "@/lib/cbe/grading";

export function GradeInput({ learnerId, defaultRaw, defaultStatus, maxScore }: { learnerId: number; defaultRaw: string; defaultStatus: string; maxScore: number }) {
  const [raw, setRaw] = useState(defaultRaw);
  const [status, setStatus] = useState(defaultStatus);
  let gradeText = "—";
  if (status === "absent") {
    gradeText = "AB";
  } else if (raw !== "") {
    try {
      const g = gradeScore(Number(raw), maxScore);
      gradeText = g ? `${g.code} (${g.roundedPct}%)` : "—";
    } catch {
      gradeText = "—";
    }
  }
  return (
    <>
      <select name={`status_${learnerId}`} value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-lg border border-border bg-bg/40 px-2">
        <option value="present">Present</option>
        <option value="absent">Absent</option>
      </select>
      <input name={`score_${learnerId}`} value={raw} onChange={(e) => setRaw(e.target.value)} className="h-9 w-28 rounded-lg border border-border bg-bg/40 px-2" inputMode="decimal" />
      <span className="text-muted">{gradeText}</span>
    </>
  );
}
