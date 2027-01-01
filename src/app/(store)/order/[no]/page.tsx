import Link from "next/link";
import { notFound } from "next/navigation";
import { ClearBag } from "@/components/ClearBag";
import { Receipt } from "@/components/Receipt";
import { ReceiptActions } from "@/components/ReceiptActions";
import { Timeline } from "@/components/Timeline";
import { formatNaira } from "@/lib/money";
import { orderByNo } from "@/lib/orders";
import { orderNo } from "@/lib/orderState";
import { confirmPayment, isMock } from "@/lib/paystack";
import { receiptData } from "@/lib/receipt";
import { niceDay } from "@/lib/stayDates";
import { isRequest } from "@/lib/stays";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata = { title: "Your receipt", robots: { index: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ no: string }>; searchParams: Promise<{ k?: string }> }) {
  const [{ no }, { k }] = await Promise.all([params, searchParams]);
  let order = await orderByNo(no);
  // The private key in the link stops anyone reading orders by guessing numbers.
  if (!order || order.accessToken !== k) notFound();
  if (order.payment !== "paid" && order.totalKobo > 0 && !isMock()) {
    try { if ((await confirmPayment(order.reference)).ok) order = (await orderByNo(no))!; }
    catch (e) { console.error("[order]", (e as Error).message); }
  }
  const number = orderNo(order.id), paid = order.payment === "paid", stay = !!order.stayFrom;
  if (isRequest(order)) {
    const confirmed = order.stockHeld && order.status !== "new";
    const message = `Hello Senator Prime Ventures, I sent booking request ${number} for ${order.items[0]?.name}.\nCheck-in: ${niceDay(order.stayFrom!)}\nCheck-out: ${niceDay(order.stayTo!)}\nGuests: ${order.guests}\nName: ${order.name}`;
    return (
      <main className="wrap sec narrow enter">
        <div className="box">
          <h1>{order.status === "cancelled" ? "This request was cancelled" : confirmed ? "Your dates are confirmed" : "Request received"}</h1>
          <p>Request <strong>{number}</strong> for <strong>{order.items[0]?.name}</strong>.</p>
          <dl className="specs"><div><dt>Check-in</dt><dd>{niceDay(order.stayFrom!)}</dd></div><div><dt>Check-out</dt><dd>{niceDay(order.stayTo!)}</dd></div><div><dt>Guests</dt><dd>{order.guests}</dd></div></dl>
          <Timeline status={order.status} paid={false} pickup={false} stay request />
          {order.status === "new" && <p className="muted">Send it to us on WhatsApp for a quicker reply.</p>}
          <div className="row"><a className="btn gold" href={whatsappLink(message)} target="_blank" rel="noreferrer">Send on WhatsApp</a><Link className="ghost" href={`/track?no=${number}`}>Track this request</Link></div>
        </div>
      </main>
    );
  }
  const receipt = receiptData(order);
  return (
    <main className="wrap sec narrow enter stack">
      {paid && !stay && <ClearBag />}
      <div className="box noprint">
        <h1>{!paid ? "Payment not confirmed yet" : stay ? "You are booked" : "Thank you, your order is in"}</h1>
        <p>{stay ? "Booking" : "Order"} <strong>{number}</strong>. {paid ? `Your receipt is below. We will be in touch on WhatsApp${stay ? " about check-in" : ""}.` : "If you have paid, refresh in a moment. If not, try again."}</p>
        {order.needsReview && <p className="error">We need to check one thing on this {stay ? "booking" : "order"}. Please message us on WhatsApp.</p>}
        <Timeline status={order.status} paid={paid} pickup={order.method === "pickup"} stay={stay} />
        {!paid && <div>{order.items.map((i) => <div className="line" key={i.id}><span className="grow">{i.name} × {i.qty}</span><span>{formatNaira(i.unitKobo * i.qty)}</span></div>)}
          <div className="line"><strong className="grow">Total</strong><strong>{formatNaira(order.totalKobo)}</strong></div></div>}
        <div className="row">
          {paid ? <Link className="btn" href={`/track?no=${number}`}>Track this {stay ? "booking" : "order"}</Link> : <Link className="btn" href={stay ? "/shop" : "/checkout"}>{stay ? "Back to the store" : "Back to checkout"}</Link>}
          <a className="ghost" href={whatsappLink(`Hello, I am asking about my ${stay ? "booking" : "order"} ${number}.`)} target="_blank" rel="noreferrer">Ask on WhatsApp</a>
        </div>
      </div>
      {paid && <><Receipt r={receipt} /><ReceiptActions r={receipt} k={order.accessToken} /></>}
    </main>
  );
}
