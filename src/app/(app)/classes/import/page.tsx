import { ClassImportForm } from "./form";
export const metadata = { title: "Import Classes" };
export default function ImportClassesPage() {
  return <div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-wider text-primary">Classes</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Import classes</h1><p className="mt-2 text-muted">Upload CSV/XLSX or paste CSV. Required: year, grade, stream. Create academic years first.</p><div className="mt-3 flex flex-wrap gap-2 text-sm"><a href="/api/import/templates/classes?format=xlsx" className="text-primary hover:underline">Download XLSX template</a><a href="/api/import/templates/classes?format=csv" className="text-primary hover:underline">Download CSV template</a></div><div className="mt-6"><ClassImportForm /></div></div>;
}
