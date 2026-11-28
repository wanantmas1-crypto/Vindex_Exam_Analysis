import { EnrolmentImportForm } from "./form";
export const metadata = { title: "Import Enrolments" };
export default function ImportEnrolmentsPage() {
  return <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Enrolments</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Import enrolments</h1><p className="mt-2 text-muted">Upload CSV/XLSX or paste CSV. Required: admissionNo, year, grade, stream. Learners, years, and classes must exist.</p><div className="mt-3 flex flex-wrap gap-2 text-sm"><a href="/api/import/templates/enrolments?format=xlsx" className="text-primary hover:underline">Download XLSX template</a><a href="/api/import/templates/enrolments?format=csv" className="text-primary hover:underline">Download CSV template</a></div><div className="mt-6"><EnrolmentImportForm /></div></div>;
}
