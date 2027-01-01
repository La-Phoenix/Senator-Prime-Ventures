import Link from "next/link";
import { notFound } from "next/navigation";
import { Notice } from "@/components/Notice";
import { OrderActions } from "@/components/OrderActions";
import { requireAdmin } from "@/lib/adminAuth";
import { formatNaira } from "@/lib/money";
import { orderByNo } from "@/lib/orders";
import { orderNo, statusLabel } from "@/lib/orderState";
import { formatPhone } from "@/lib/phone";
import { niceDay, nightsBetween } from "@/lib/stayDates";
import { isRequest } from "@/lib/stays";

const when = (d: Date) => d.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

export default async function OrderDetails({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ notice?: string }> }) {
  await requireAdmin();
  const [{ no }, { notice }] = await Promise.all([params, searchParams]);
  const o = await orderByNo(no);
  if (!o) notFound();
  const number = orderNo(o.id), stay = !!o.stayFrom, request = isRequest(o), paid = o.payment === "paid";
  const facts: [string, React.ReactNode][] = [
    ["Name", o.name],
    ["Phone", <a key="p" href={`tel:${o.phone}`}>{formatPhone(o.phone)}</a>],
    ...(o.email ? [["Email", <a key="e" href={`mailto:${o.email}`}>{o.email}</a>] as [string, React.ReactNode]] : []),
    ...(stay
      ? [["Check-in", niceDay(o.stayFrom!)], ["Check-out", niceDay(o.stayTo!)], ["Nights", nightsBetween(o.stayFrom!, o.stayTo!)], ["Guests", o.guests]] as [string, React.ReactNode][]
      : [["How", o.method === "pickup" ? "Pickup" : `Delivery to ${o.zoneName}`], ...(o.method === "delivery" ? [["Address", o.address]] : [])] as [string, React.ReactNode][]),
    ...(o.note ? [["Note", o.note] as [string, React.ReactNode]] : []),
    ["Placed", when(o.createdAt)],
    ...(o.paidAt ? [["Paid", when(o.paidAt)] as [string, React.ReactNode]] : []),
    ...(!request ? [["Paystack reference", o.reference] as [string, React.ReactNode]] : []),
  ];
  return (
    <>
      <Link href="/admin/orders">← All orders</Link>
      <h1>{number}</h1>
      <Notice text={notice} />
      <div className="row"><span className="pill">{statusLabel(o.status, stay)}</span><span className="pill">{request ? "Request" : paid ? "Paid" : "Not paid"}</span>{o.needsReview && <span className="pill error">Check this order</span>}</div>
      <section className="box" aria-label="Items">
        <h2>{stay ? "Booking" : "Items"}</h2>
        {o.items.map((i) => (
          <div className="line" key={i.id}>
            <span className="grow">{i.productId ? <Link href={`/admin/products/${i.productId}`}>{i.name}</Link> : i.name}{!request && ` × ${i.qty}`}</span>
            <strong>{request ? "Price to be agreed" : formatNaira(i.unitKobo * i.qty)}</strong>
          </div>
        ))}
        {!stay && <div className="line"><span className="grow">Delivery</span><span>{formatNaira(o.deliveryKobo)}</span></div>}
        {!request && <div className="line"><strong className="grow">Total</strong><strong>{formatNaira(o.totalKobo)}</strong></div>}
      </section>
      <section className="box" aria-label="Customer">
        <h2>Customer and {stay ? "stay" : "delivery"}</h2>
        <dl className="facts">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      </section>
      <div className="row">
        <OrderActions o={o} back={`/admin/orders/${number}`} />
        {paid && <a className="ghost" href={`/order/${number}?k=${o.accessToken}`} target="_blank" rel="noreferrer">View receipt</a>}
      </div>
    </>
  );
}
