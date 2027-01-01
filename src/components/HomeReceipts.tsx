"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { forgetReceipts, savedReceipts, type Saved } from "@/lib/receiptStore";

export function HomeReceipts() {
  const [list, setList] = useState<Saved[]>([]);
  useEffect(() => setList(savedReceipts()), []);
  return (
    <section className="wrap sec" id="receipts">
      <div className="box receipts">
        <div className="row between">
          <div><h2>Your receipts</h2><p className="muted">{list.length ? "Saved on this device." : "Paid before? Find your receipt with your order number and phone."}</p></div>
          <Link className="btn" href="/track">Find a receipt</Link>
        </div>
        {list.slice(0, 3).map((r) => <div className="line" key={r.no}><span className="grow"><strong>{r.no}</strong> <span className="muted">{r.date}</span></span><strong>{r.total}</strong><Link className="ghost" href={`/order/${r.no}?k=${r.k}`}>View receipt</Link></div>)}
        {list.length > 0 && <div><button type="button" className="ghost" onClick={() => { forgetReceipts(); setList([]); }}>Remove from this device</button></div>}
      </div>
    </section>
  );
}
