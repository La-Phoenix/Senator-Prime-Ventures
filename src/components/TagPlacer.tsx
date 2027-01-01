"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useTransition } from "react";
import { tagScene } from "@/app/admin/actions";

type Props = { sceneId: number; image: string; name: string; products: { id: number; name: string }[]; tags: { id: number; x: number; y: number }[] };

export function TagPlacer({ sceneId, image, name, products, tags }: Props) {
  const [productId, setProduct] = useState(products[0].id);
  const [x, setX] = useState(50), [y, setY] = useState(50);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const place = (px: number, py: number) => start(async () => { setError((await tagScene({ sceneId, productId, x: px, y: py })).error ?? ""); });
  return (
    <div className="stack">
      <label className="field">Product to place<select value={productId} onChange={(e) => setProduct(Number(e.target.value))}>{products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <p className="muted">Tap where it appears in the photo. Tapping again moves it.</p>
      <button type="button" className="placer" disabled={busy} aria-label="Scene photo. Tap to place the chosen product" onClick={(e) => {
        if (!e.detail) return; // keyboard users use the position boxes below
        const r = e.currentTarget.getBoundingClientRect();
        place(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
      }}>
        <img src={image} alt={name} />
        {tags.map((t, i) => <span key={t.id} className="mark" style={{ left: `${t.x}%`, top: `${t.y}%` }}>{i + 1}</span>)}
      </button>
      <div className="row">
        <label className="field">Across (%)<input type="number" min={0} max={100} value={x} onChange={(e) => setX(Number(e.target.value))} /></label>
        <label className="field">Down (%)<input type="number" min={0} max={100} value={y} onChange={(e) => setY(Number(e.target.value))} /></label>
        <button type="button" className="ghost" disabled={busy} onClick={() => place(x, y)}>Place by position</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
