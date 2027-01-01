"use client";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { addToBag, bagTotal, setBag, useBag, type Line } from "@/lib/bag";
import { formatNaira } from "@/lib/money";
import { whatsappLink } from "@/lib/whatsapp";

const listeners = new Set<() => void>();
const openDrawer = () => listeners.forEach((l) => l());

export function AddToBag({ line }: { line: Omit<Line, "qty"> }) {
  return <button type="button" className="btn" onClick={() => { addToBag(line); openDrawer(); }}>Add to bag</button>;
}

/** The header button and the drawer it opens. */
export function BagButton({ className = "ghost" }: { className?: string }) {
  const lines = useBag();
  const count = lines.reduce((n, l) => n + l.qty, 0);
  return <button type="button" className={className} onClick={openDrawer}>Bag{count > 0 && <span className="count" key={count}>{count}</span>}</button>;
}

export function BagDrawer() {
  const lines = useBag();
  const path = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  useEffect(() => { const show = () => setOpenOn(location.pathname); listeners.add(show); return () => { listeners.delete(show); }; }, []);
  // Moving to another page closes the drawer.
  if (openOn !== path) return null;
  const close = () => setOpenOn(null);
  const order = `Hello Senator Prime Ventures, I would like to order:\n${lines.map((l) => `- ${l.name} x${l.qty} (${formatNaira(l.priceKobo * l.qty)})`).join("\n")}\nSubtotal: ${formatNaira(bagTotal(lines))}`;
  return (
    <>
      <button type="button" className="scrim" aria-label="Close bag" onClick={close} />
      <aside className="drawer" role="dialog" aria-label="Your bag">
        <div className="row between"><h2>Your bag</h2><button type="button" className="ghost" onClick={close}>Close</button></div>
        {!lines.length && <p className="muted">Your bag is empty. Add something you like and it will show here.</p>}
        {lines.map((l) => (
          <div className="line" key={l.id}>
            <img className="thumb" src={l.image} alt="" />
            <div className="grow"><strong>{l.name}</strong><div className="muted">{formatNaira(l.priceKobo * l.qty)}</div></div>
            <div className="row">
              <button type="button" className="step" aria-label={`One fewer ${l.name}`} onClick={() => setBag(l.qty > 1 ? lines.map((x) => (x.id === l.id ? { ...x, qty: x.qty - 1 } : x)) : lines.filter((x) => x.id !== l.id))}>−</button>
              <span>{l.qty}</span>
              <button type="button" className="step" aria-label={`One more ${l.name}`} disabled={l.qty >= l.max} onClick={() => addToBag(l)}>+</button>
            </div>
          </div>
        ))}
        {lines.length > 0 && <>
          <div className="row between"><strong>Subtotal</strong><strong>{formatNaira(bagTotal(lines))}</strong></div>
          <p className="muted">Delivery is added at checkout.</p>
          <Link className="btn" href="/checkout" onClick={close}>Checkout</Link>
          <a className="ghost" href={whatsappLink(order)} target="_blank" rel="noreferrer">Order on WhatsApp</a>
        </>}
      </aside>
    </>
  );
}
