"use client";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { checkout, quoteBag } from "@/app/(store)/actions";
import { setBag, useBag } from "@/lib/bag";
import { formatNaira } from "@/lib/money";

type Quote = Awaited<ReturnType<typeof quoteBag>>;

export function CheckoutForm() {
  const lines = useBag();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [v, setV] = useState({ name: "", phone: "", email: "", address: "", note: "" });
  const [method, setMethod] = useState<"delivery" | "pickup">("delivery");
  const [zoneId, setZone] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, start] = useTransition();
  const ids = lines.map((l) => l.id).join(",");
  useEffect(() => { if (ids) quoteBag(ids.split(",").map(Number)).then(setQuote).catch(() => setError("We could not check your bag. Reload the page.")); }, [ids]);

  if (!lines.length) return <div className="box"><p className="muted">Your bag is empty.</p><div><Link className="btn" href="/shop">Browse products</Link></div></div>;
  if (!quote) return <p role="status">{error || "Checking your bag..."}</p>;
  const priced = lines.map((l) => ({ line: l, now: quote.items.find((i) => i.id === l.id) }));
  const gone = priced.filter((p) => !p.now || p.now.quantity < p.line.qty);
  const subtotal = priced.reduce((n, p) => n + (p.now?.priceKobo ?? 0) * p.line.qty, 0);
  const zone = quote.zones.find((z) => z.id === zoneId);
  const fee = method === "delivery" ? zone?.feeKobo : 0;
  const how = quote.zones.length ? method : "pickup";
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });
  function submit(e: React.FormEvent) {
    e.preventDefault(); setError("");
    start(async () => {
      const result = await checkout({ ...v, method: how, zoneId, items: lines.map((l) => ({ id: l.id, qty: l.qty })) });
      if ("error" in result) setError(result.error); else location.assign(result.url);
    });
  }
  return (
    <form className="box" onSubmit={submit}>
      {priced.map(({ line, now }) => <div className="line" key={line.id}><span className="grow">{now?.name ?? line.name} × {line.qty}</span><strong>{now && now.quantity >= line.qty ? formatNaira(now.priceKobo * line.qty) : "Not available"}</strong></div>)}
      {gone.length > 0 && <div className="row"><p className="error" role="alert">Some items are no longer available in that number.</p><button type="button" className="ghost" onClick={() => setBag(lines.filter((l) => !gone.some((g) => g.line.id === l.id)))}>Remove them</button></div>}
      <label className="field">Full name<input value={v.name} onChange={set("name")} autoComplete="name" required /></label>
      <label className="field">Phone number<input type="tel" value={v.phone} onChange={set("phone")} autoComplete="tel" required /></label>
      <label className="field">Email for your receipt<input type="email" value={v.email} onChange={set("email")} autoComplete="email" required /></label>
      {quote.zones.length > 0 && <fieldset className="choices"><legend>How will you get it?</legend>
        <label className="check"><input type="radio" name="method" checked={method === "delivery"} onChange={() => setMethod("delivery")} />Delivery</label>
        <label className="check"><input type="radio" name="method" checked={method === "pickup"} onChange={() => setMethod("pickup")} />Pickup</label>
      </fieldset>}
      {!quote.zones.length && <p className="muted">Pickup only for now. Message us on WhatsApp about delivery.</p>}
      {how === "delivery" && <>
        <label className="field">Delivery area<select value={zoneId ?? ""} onChange={(e) => setZone(Number(e.target.value) || null)} required><option value="">Choose your area</option>{quote.zones.map((z) => <option key={z.id} value={z.id}>{z.name} ({formatNaira(z.feeKobo)})</option>)}</select></label>
        <label className="field">Delivery address<input value={v.address} onChange={set("address")} autoComplete="street-address" required /></label>
      </>}
      <label className="field">Note (optional)<input value={v.note} onChange={set("note")} maxLength={300} /></label>
      <div className="line"><span className="grow">Delivery</span><span>{how === "pickup" ? "Pickup, free" : fee === undefined ? "Choose your area" : formatNaira(fee)}</span></div>
      <div className="line"><strong className="grow">Total</strong><strong className="price">{formatNaira(subtotal + (how === "delivery" ? fee ?? 0 : 0))}</strong></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy || gone.length > 0}>{busy ? "Starting payment..." : "Pay with Paystack"}</button>
    </form>
  );
}
