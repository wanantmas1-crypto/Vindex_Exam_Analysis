"use client";
import { useState } from "react";
import { gradeScore } from "@/lib/cbe/grading";

export function MarkRow({ learner, defaultStatus, defaultRaw, maxScore }: { learner: any; defaultStatus: string; defaultRaw: string; maxScore: number }) {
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
    <tr className="border-t border-border">
      <td className="px-3 py-2 font-medium">{[learner.surname, learner.firstName, learner.lastName].filter(Boolean).join(" ")}<input type="hidden" name="learnerId" value={learner.id} /></td>
      <td className="px-3 py-2"><select name={`status_${learner.id}`} value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 rounded-lg border border-border bg-bg/40 px-2"><option value="present">Present</option><option value="absent">Absent</option></select></td>
      <td className="px-3 py-2"><input name={`score_${learner.id}`} value={raw} onChange={(e) => setRaw(e.target.value)} className="h-9 w-28 rounded-lg border border-border bg-bg/40 px-2" inputMode="decimal" /></td>
      <td className="px-3 py-2 text-muted">{gradeText}</td>
    </tr>
  );
}
