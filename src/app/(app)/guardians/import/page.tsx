import { GuardianImportForm } from "./form";

export const metadata = { title: "Import Guardians" };

export default function ImportGuardiansPage() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wider text-primary">Guardians</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Import guardians</h1>
      <p className="mt-2 text-muted">Upload CSV/XLSX or paste CSV. Required: name, phone. Optional: email, learnerAdmissionNo (to link).</p>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        <a href="/api/import/templates/guardians?format=xlsx" className="text-primary hover:underline">Download XLSX template</a>
        <a href="/api/import/templates/guardians?format=csv" className="text-primary hover:underline">Download CSV template</a>
      </div>
      <div className="mt-6"><GuardianImportForm /></div>
    </div>
  );
}
