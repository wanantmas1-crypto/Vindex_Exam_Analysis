import { AreaImportForm } from "./form";
export const metadata = { title: "Import Learning Areas" };
export default function ImportAreasPage() {
  return <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Learning Areas</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Import learning areas</h1><p className="mt-2 text-muted">Upload CSV/XLSX or paste CSV. Required: code, name.</p><div className="mt-3 flex flex-wrap gap-2 text-sm"><a href="/api/import/templates/areas?format=xlsx" className="text-primary hover:underline">Download XLSX template</a><a href="/api/import/templates/areas?format=csv" className="text-primary hover:underline">Download CSV template</a></div><div className="mt-6"><AreaImportForm /></div></div>;
}
