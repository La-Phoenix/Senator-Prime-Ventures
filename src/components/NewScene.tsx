"use client";
import { useState, useTransition } from "react";
import { createScene } from "@/app/admin/actions";
import { upload } from "./ProductForm";

export function NewScene() {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  function add(file: File) {
    setError("");
    start(async () => {
      let url: string;
      try { url = await upload(file, "image"); } catch (e) { setError((e as Error).message); return; }
      const result = await createScene(name, url);
      if (result?.error) setError(result.error);
    });
  }
  return (
    <div className="stack">
      <label className="field">Scene name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lounge" maxLength={40} /></label>
      <label className="field">Scene photo (landscape works best)<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy || name.trim().length < 2} onChange={(e) => { const f = e.target.files?.[0]; if (f) add(f); e.target.value = ""; }} /></label>
      {busy && <p role="status">Adding scene...</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
