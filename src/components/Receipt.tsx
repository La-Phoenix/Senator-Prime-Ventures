/* eslint-disable @next/next/no-img-element */
import type { ReceiptData } from "@/lib/receipt";

export function Receipt({ r }: { r: ReceiptData }) {
  return (
    <article className="rcpt" aria-label={`Receipt ${r.no}`}>
      <header><img src="/icons/icon-192.png" alt="" width={76} height={76} /><strong>SENATOR PRIME VENTURES</strong><small>{r.stay ? "Booking receipt" : "Receipt"}</small></header>
      <div className="rcpt-body">
        <h2>{r.no}</h2>
        <p className="muted">{r.date}</p>
        <p className="stamp">✓ Paid</p>
        <div className="rcpt-lines">{r.lines.map((l, i) => <div className="line" key={i}><span className="grow"><strong>{l.name}</strong><br /><small className="muted">{l.detail}</small></span><span>{l.total}</span></div>)}</div>
        <dl>
          {r.sums.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
          <div className="tot"><dt>Total paid</dt><dd>{r.total}</dd></div>
        </dl>
        <dl className="rcpt-facts">
          {[...r.facts, ["Billed to", `${r.name}, ${r.phone}`], ["Paystack reference", r.reference]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <p className="rcpt-thanks">Thank you.</p>
      </div>
    </article>
  );
}
