"use client";
export function ConfirmButton({ question, children }: { question: string; children: React.ReactNode }) {
  return <button className="ghost" onClick={(e) => { if (!confirm(question)) e.preventDefault(); }}>{children}</button>;
}
