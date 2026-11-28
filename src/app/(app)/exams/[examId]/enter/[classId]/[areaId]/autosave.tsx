"use client";

import { useEffect, useRef, useState } from "react";

export function MarkAutosave({ examId, classId, areaId }: { examId: number; classId: number; areaId: number }) {
  const [status, setStatus] = useState<string>("");
  const timer = useRef<any>(null);

  useEffect(() => {
    const form = document.getElementById("marks-form") as HTMLFormElement | null;
    if (!form) return;
    const handler = () => {
      setStatus("Saving...");
      clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        const learnerIds = Array.from(form.querySelectorAll<HTMLInputElement>('input[name="learnerId"]')).map((i) => Number(i.value));
        const marks = learnerIds.map((learnerId) => {
          const status = (form.querySelector(`[name="status_${learnerId}"]`) as HTMLSelectElement | null)?.value || "present";
          const raw = (form.querySelector(`[name="score_${learnerId}"]`) as HTMLInputElement | null)?.value || "";
          return { learnerId, status, raw };
        });
        try {
          const res = await fetch(`/api/exams/${examId}/autosave/${classId}/${areaId}`, {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ marks }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) setStatus(data.error || "Save failed");
          else setStatus(`Saved ${new Date().toLocaleTimeString()}`);
        } catch { setStatus("Save failed"); }
      }, 900);
    };
    form.addEventListener("input", handler);
    form.addEventListener("change", handler);
    return () => { form.removeEventListener("input", handler); form.removeEventListener("change", handler); clearTimeout(timer.current); };
  }, [examId, classId, areaId]);

  return <div className="text-xs text-muted min-h-5" aria-live="polite">{status}</div>;
}
