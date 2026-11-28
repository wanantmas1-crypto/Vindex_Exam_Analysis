"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="h-10 rounded-xl bg-primary px-4 text-sm font-semibold text-white print:hidden">Print / Save PDF</button>;
}
