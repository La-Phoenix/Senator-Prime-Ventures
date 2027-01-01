import Link from "next/link";
import { advanceOrder, confirmStayRequest } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Notice } from "@/components/Notice";
import { requireAdmin } from "@/lib/adminAuth";
import { formatNaira } from "@/lib/money";
import { listOrders } from "@/lib/orders";
import { nextStep, orderNo, STATUS_LABEL, statusLabel, type Status } from "@/lib/orderState";
import { reconcileStale } from "@/lib/paystack";
import { formatPhone } from "@/lib/phone";
import { isRequest } from "@/lib/stays";
import { niceDay } from "@/lib/stayDates";

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; notice?: string }> }) {
  await requireAdmin();
  const { status, notice } = await searchParams;
  const filter = status && status in STATUS_LABEL ? (status as Status) : undefined;
  await reconcileStale();
  const orders = await listOrders(filter);
  return (
    <>
      <h1>Orders and bookings</h1>
      <Notice text={notice} />
      <nav className="row" aria-label="Filter by status">
        <Link className={filter ? "ghost" : "btn"} href="/admin/orders">All</Link>
        {Object.entries(STATUS_LABEL).map(([k, label]) => <Link key={k} className={filter === k ? "btn" : "ghost"} href={`/admin/orders?status=${k}`}>{label}</Link>)}
      </nav>
      <section className="box" aria-label="Order list">
        {!orders.length && <p className="muted">No orders here yet.</p>}
        {orders.map((o) => {
          const request = isRequest(o);
          const next = o.payment === "paid" || (request && o.stockHeld) ? nextStep(o.status) : undefined;
          return (
            <div className="line" key={o.id}>
              <div className="grow">
                <strong>{orderNo(o.id)}</strong> <span className="pill">{statusLabel(o.status, !!o.stayFrom)}</span> <span className="pill">{request ? "Request" : o.payment === "paid" ? "Paid" : "Not paid"}</span> {o.needsReview && <span className="pill error">Check this order</span>}
                <div>{o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")} · {request ? "Price to be agreed" : formatNaira(o.totalKobo)}</div>
                <div className="muted">{o.name} · {formatPhone(o.phone)} · {o.stayFrom ? `${niceDay(o.stayFrom)} to ${niceDay(o.stayTo!)}, ${o.guests} guest(s)` : o.method === "pickup" ? "Pickup" : `${o.zoneName}: ${o.address}`}{o.note ? ` · Note: ${o.note}` : ""}</div>
              </div>
              <a className="ghost" href={`https://wa.me/${o.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
              {request && o.status === "new" && <form action={confirmStayRequest}><input type="hidden" name="id" value={o.id} /><button className="btn">Confirm and close these nights</button></form>}
              {next && <form action={advanceOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value={next} /><button className="btn">Mark {statusLabel(next, !!o.stayFrom).toLowerCase()}</button></form>}
              {o.status !== "cancelled" && o.status !== "delivered" && <form action={advanceOrder}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="to" value="cancelled" /><ConfirmButton question={`Cancel ${orderNo(o.id)}? Any refund must be made in Paystack.`}>Cancel</ConfirmButton></form>}
            </div>
          );
        })}
      </section>
    </>
  );
}
