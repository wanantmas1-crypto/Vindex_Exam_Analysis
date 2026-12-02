"use client";
import { useActionState, useState } from "react";
import { createExamAction, type ExamFormState } from "./actions";

const initial: ExamFormState = {};

export function NewExamForm({ terms, areas }: { terms: any[]; areas: any[] }) {
  const [state, action, pending] = useActionState(createExamAction, initial);
  const [allAreasMode, setAllAreasMode] = useState(true);
  const [selectedGrades, setSelectedGrades] = useState<number[]>([7, 8, 9]);
  const [selectedAreas, setSelectedAreas] = useState<number[]>([]);
  function toggleGrade(g: number) {
    setSelectedGrades(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);
  }
  function toggleArea(id: number) {
    setSelectedAreas(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  return (
    <form action={action} className="mt-6 space-y-4 rounded-2xl border border-border bg-surface p-6 shadow-sm">
      {state.error && <div className="rounded-xl border border-danger/20 bg-danger/10 p-3 text-sm text-danger">{state.error}</div>}
      <input type="hidden" name="grades" value={selectedGrades.join(",")} />
      <input type="hidden" name="areaMode" value={allAreasMode ? "all" : "selected"} />
      <input type="hidden" name="selectedAreaIds" value={selectedAreas.join(",")} />
      <div><label className="mb-1.5 block text-sm font-medium">Exam name</label><input name="name" required placeholder="Term 1 Opener" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" />{state.fieldErrors?.name && <p className="mt-1 text-xs text-danger">{state.fieldErrors.name}</p>}</div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Exam type</label><select name="kind" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="opener">Opener</option><option value="cat">CAT</option><option value="midterm">Midterm</option><option value="endterm">Endterm</option></select>{state.fieldErrors?.kind && <p className="mt-1 text-xs text-danger">{state.fieldErrors.kind}</p>}</div>
        <div><label className="mb-1.5 block text-sm font-medium">Term</label><select name="termId" required className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm"><option value="">Select term</option>{terms.map((t: any) => <option key={t.id} value={t.id}>{t.academicYear.year} T{t.number}</option>)}</select>{state.fieldErrors?.termId && <p className="mt-1 text-xs text-danger">{state.fieldErrors.termId}</p>}</div>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Grades to include</label>
        <div className="flex flex-wrap gap-4">
          {[7,8,9].map(g => (
            <label key={g} className="inline-flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedGrades.includes(g)} onChange={() => toggleGrade(g)} className="h-4 w-4" /> Grade {g}</label>
          ))}
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-sm font-medium">Learning areas</label>
        <div className="flex gap-4 mb-2">
          <label className="inline-flex items-center gap-2 text-sm"><input type="radio" name="areaModeRadio" checked={allAreasMode} onChange={() => setAllAreasMode(true)} /> All learning areas</label>
          <label className="inline-flex items-center gap-2 text-sm"><input type="radio" name="areaModeRadio" checked={!allAreasMode} onChange={() => setAllAreasMode(false)} /> Selected learning areas</label>
        </div>
        {!allAreasMode && (
          <div className="max-h-48 overflow-y-auto rounded-xl border border-border p-3 space-y-2">
            {areas.map((a: any) => (
              <label key={a.id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={selectedAreas.includes(a.id)} onChange={() => toggleArea(a.id)} className="h-4 w-4" /> {a.name} ({a.code})</label>
            ))}
            {areas.length === 0 && <p className="text-sm text-muted">No learning areas found.</p>}
          </div>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="mb-1.5 block text-sm font-medium">Default maximum score (out of 100)</label><input name="maxScore" type="number" defaultValue="100" min="1" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
        <div><label className="mb-1.5 block text-sm font-medium">Default weight (customizable)</label><input name="weight" type="number" step="0.1" defaultValue="1" min="0.1" className="h-11 w-full rounded-xl border border-border bg-bg/40 px-3 text-sm" /></div>
      </div>
      <button disabled={pending || selectedGrades.length === 0} className="h-11 rounded-xl bg-primary px-5 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Creating..." : "Create exam"}</button>
    </form>
  );
}
