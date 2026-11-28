import { LearnerImportForm } from "./form";

export const metadata = { title: "Import Learners" };

export default function ImportLearnersPage() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Learners</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Import learners</h1>
      <p className="mt-2 text-muted">Upload CSV/XLSX or paste CSV. Required: admissionNo, firstName. Optional: surname, lastName, gender (M/F).</p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href="/api/import/templates/learners?format=xlsx" className="text-primary hover:underline">Download XLSX template</a>
        <a href="/api/import/templates/learners?format=csv" className="text-primary hover:underline">Download CSV template</a>
      </div>
      <div className="mt-6"><LearnerImportForm /></div>
    </div>
  );
}
