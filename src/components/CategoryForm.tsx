"use client";
import { startTransition, useActionState, useState } from "react";
import { submitCategory, type FormState } from "@/app/admin/actions";
import { SELLING_MODES } from "@/lib/constants";
import type { AttributeField } from "@/lib/schema";

type Row = { id: number; label: string; type: AttributeField["type"]; options: string; required: boolean };
type Category = { id: number; name: string; sellingMode: keyof typeof SELLING_MODES; fields: AttributeField[] };

export function CategoryForm({ category }: { category?: Category }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitCategory, {});
  const [name, setName] = useState(category?.name ?? "");
  const [sellingMode, setMode] = useState(category?.sellingMode ?? "buy");
  const [rows, setRows] = useState<Row[]>(() => (category?.fields ?? []).map((f, id) => ({ id, label: f.label, type: f.type, options: f.options.join(", "), required: f.required })));
  const edit = (id: number, patch: Partial<Row>) => setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const data = JSON.stringify({ name, sellingMode, fields: rows.map((r) => ({ label: r.label, type: r.type, required: r.required, options: r.options.split(",").map((o) => o.trim()).filter(Boolean) })) });
  // Calls the action directly (not <form action>) so the fields keep their values if saving fails.
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); const form = new FormData(e.currentTarget); startTransition(() => action(form)); }}>
      <input type="hidden" name="id" value={category?.id ?? ""} /><input type="hidden" name="data" value={data} />
      <div className="row">
        <label className="field grow">Category name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Generators" required /></label>
        <label className="field grow">How it sells<select value={sellingMode} onChange={(e) => setMode(e.target.value as Category["sellingMode"])}>{Object.entries(SELLING_MODES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <strong>Extra details for products in this category</strong>
      {rows.map((r) => (
        <div className="row line" key={r.id}>
          <label className="field grow">Field name<input value={r.label} onChange={(e) => edit(r.id, { label: e.target.value })} placeholder="e.g. Capacity" /></label>
          <label className="field">Type<select value={r.type} onChange={(e) => edit(r.id, { type: e.target.value as Row["type"] })}><option value="text">Text</option><option value="number">Number</option><option value="select">Choice list</option></select></label>
          {r.type === "select" && <label className="field grow">Choices, separated by commas<input value={r.options} onChange={(e) => edit(r.id, { options: e.target.value })} /></label>}
          <label className="check"><input type="checkbox" checked={r.required} onChange={(e) => edit(r.id, { required: e.target.checked })} />Required</label>
          <button type="button" className="ghost" onClick={() => setRows(rows.filter((x) => x.id !== r.id))}>Remove</button>
        </div>
      ))}
      <div><button type="button" className="ghost" onClick={() => setRows([...rows, { id: Math.max(-1, ...rows.map((r) => r.id)) + 1, label: "", type: "text", options: "", required: false }])}>Add a field</button></div>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div><button className="btn" disabled={pending}>{pending ? "Saving..." : category ? "Save changes" : "Add category"}</button></div>
    </form>
  );
}
