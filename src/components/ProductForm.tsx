"use client";
/* eslint-disable @next/next/no-img-element */
import { startTransition, useActionState, useState } from "react";
import { submitProduct, type FormState } from "@/app/admin/actions";
import { MAX_IMAGE_BYTES, MAX_IMAGES, MAX_VIDEO_BYTES, MAX_VIDEO_SECONDS } from "@/lib/constants";
import type { AttributeField } from "@/lib/schema";

type Category = { id: number; name: string; sellingMode: string; fields: AttributeField[] };
type Product = { id: number; categoryId: number; name: string; description: string; priceKobo: number; quantity: number; condition: "new" | "used"; attributes: Record<string, string>; images: string[]; video: string | null; status: "draft" | "published"; guests: number; cautionKobo: number; calendarUrl: string };

export async function upload(file: File, kind: "image" | "video"): Promise<string> {
  const target = await fetch(`/api/admin/upload?kind=${kind}`).then((r) => r.json());
  if (target.error) throw new Error(target.error);
  const body = new FormData();
  for (const [k, v] of Object.entries(target.fields)) body.append(k, String(v));
  body.append("file", file);
  const res = await fetch(target.url, { method: "POST", body });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.secure_url) throw new Error(json.error?.message ?? json.error ?? "Upload failed. Try again.");
  return json.secure_url;
}

const videoSeconds = (file: File) => new Promise<number>((resolve) => {
  const v = document.createElement("video"), url = URL.createObjectURL(file);
  const finish = (n: number) => { URL.revokeObjectURL(url); resolve(n); };
  v.preload = "metadata"; v.onloadedmetadata = () => finish(v.duration); v.onerror = () => finish(0); v.src = url;
});

export function ProductForm({ categories, product }: { categories: Category[]; product?: Product }) {
  const [state, action, pending] = useActionState<FormState, FormData>(submitProduct, {});
  const [v, setV] = useState({
    categoryId: product?.categoryId ?? categories[0].id, name: product?.name ?? "", description: product?.description ?? "",
    price: product?.priceKobo ? String(product.priceKobo / 100) : "",
    guests: String(product?.guests ?? 2), caution: product?.cautionKobo ? String(product.cautionKobo / 100) : "", calendarUrl: product?.calendarUrl ?? "", quantity: String(product?.quantity ?? 1), condition: product?.condition ?? "new",
  });
  const [attributes, setAttributes] = useState<Record<string, string>>(product?.attributes ?? {});
  const [images, setImages] = useState<string[]>(product?.images ?? []);
  const [video, setVideo] = useState<string | null>(product?.video ?? null);
  const [busy, setBusy] = useState("");
  const [uploadError, setUploadError] = useState("");
  const set = (key: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setV({ ...v, [key]: e.target.value });
  const category = categories.find((c) => c.id === Number(v.categoryId)) ?? categories[0];

  const stay = category.sellingMode === "stay";

  async function addImages(files: File[]) {
    setUploadError("");
    for (const file of files.slice(0, MAX_IMAGES - images.length)) {
      if (file.size > MAX_IMAGE_BYTES) { setUploadError(`${file.name} is over 8 MB.`); continue; }
      setBusy(`Uploading ${file.name}...`);
      try { const url = await upload(file, "image"); setImages((all) => [...all, url]); }
      catch (e) { setUploadError((e as Error).message); }
    }
    setBusy("");
  }
  async function addVideo(file: File) {
    setUploadError("");
    if (file.size > MAX_VIDEO_BYTES) return setUploadError("The video is over 50 MB.");
    if ((await videoSeconds(file)) > MAX_VIDEO_SECONDS + 1) return setUploadError("Keep the video to 60 seconds or less.");
    setBusy("Uploading video...");
    try { setVideo(await upload(file, "video")); } catch (e) { setUploadError((e as Error).message); }
    setBusy("");
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const publish = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish";
    const form = new FormData();
    form.set("id", String(product?.id ?? ""));
    form.set("data", JSON.stringify({ ...v, categoryId: Number(v.categoryId), quantity: stay ? 1 : Number(v.quantity), guests: Number(v.guests) || 1, attributes, images, video, publish }));
    startTransition(() => action(form));
  }

  return (
    <form className="stack" onSubmit={submit}>
      <section className="box">
        <h2>Details</h2>
        <label className="field">Category<select value={v.categoryId} onChange={set("categoryId")}>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="field">{stay ? "Name of the place" : "Product name"}<input value={v.name} onChange={set("name")} required maxLength={120} /></label>
        <label className="field">Description<textarea rows={4} value={v.description} onChange={set("description")} maxLength={4000} /></label>
        <div className="row">
          <label className="field grow">{stay ? "Price per night (₦)" : "Price (₦)"}<input inputMode="decimal" value={v.price} onChange={set("price")} placeholder="Empty means price on request" /></label>
          {stay ? <>
            <label className="field grow">Most guests<input type="number" min={1} max={50} value={v.guests} onChange={set("guests")} required /></label>
            <label className="field grow">Caution deposit (₦)<input inputMode="decimal" value={v.caution} onChange={set("caution")} placeholder="Optional" /></label>
          </> : <>
            <label className="field grow">Quantity<input type="number" min={0} value={v.quantity} onChange={set("quantity")} required /></label>
            <label className="field grow">Condition<select value={v.condition} onChange={set("condition")}><option value="new">New</option><option value="used">Used</option></select></label>
          </>}
        </div>
        {stay && <label className="field">Airbnb calendar link (optional)<input type="url" value={v.calendarUrl} onChange={set("calendarUrl")} placeholder="https://www.airbnb.com/calendar/ical/..." /></label>}
        {category.fields.map((f) => (
          <label className="field" key={`${category.id}-${f.key}`}>{f.label}{f.required ? " (required to publish)" : ""}
            {f.type === "select"
              ? <select value={attributes[f.key] ?? ""} onChange={(e) => setAttributes({ ...attributes, [f.key]: e.target.value })}><option value="">Choose...</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              : <input inputMode={f.type === "number" ? "decimal" : undefined} value={attributes[f.key] ?? ""} onChange={(e) => setAttributes({ ...attributes, [f.key]: e.target.value })} />}
          </label>
        ))}
      </section>
      <section className="box">
        <h2>Photos</h2>
        <p className="muted">At least one photo is needed to publish. The first is the cover. JPG, PNG or WebP, up to 8 MB each.</p>
        <div className="row">
          {images.map((url, i) => (
            <figure key={url} className="stack" style={{ margin: 0, gap: 6 }}>
              <img className="thumb" src={url} alt={`Photo ${i + 1}`} style={{ width: 140, height: 105 }} />
              {i === 0 ? <span className="pill">Cover</span> : <button type="button" className="ghost" onClick={() => setImages([url, ...images.filter((u) => u !== url)])}>Make cover</button>}
              <button type="button" className="ghost" onClick={() => setImages(images.filter((u) => u !== url))}>Remove</button>
            </figure>
          ))}
        </div>
        <label className="field">Add photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!!busy || images.length >= MAX_IMAGES} onChange={(e) => { addImages(Array.from(e.target.files ?? [])); e.target.value = ""; }} /></label>
        <h2>Video (optional)</h2>
        <p className="muted">MP4, MOV or WebM, up to 60 seconds and 50 MB.</p>
        {video && <div className="stack"><video src={video} controls playsInline preload="metadata" style={{ width: "100%", maxWidth: 420, borderRadius: 16 }} /><div><button type="button" className="ghost" onClick={() => setVideo(null)}>Remove video</button></div></div>}
        <label className="field">{video ? "Replace video" : "Add a video"}<input type="file" accept="video/mp4,video/quicktime,video/webm" disabled={!!busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) addVideo(file); e.target.value = ""; }} /></label>
        <p role="status">{busy}</p>
        {uploadError && <p className="error" role="alert">{uploadError}</p>}
      </section>
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="row">
        <button className="btn" value="publish" disabled={pending || !!busy}>{product?.status === "published" ? "Save and keep published" : "Publish"}</button>
        <button className="ghost" value="draft" disabled={pending || !!busy}>Save as draft</button>
      </div>
    </form>
  );
}
