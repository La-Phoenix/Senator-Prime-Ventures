import Link from "next/link";
import { Notice } from "@/components/Notice";
import { OrderActions } from "@/components/OrderActions";
import { requireAdmin } from "@/lib/adminAuth";
import { formatNaira } from "@/lib/money";
import { listOrders } from "@/lib/orders";
import { orderNo, STATUS_LABEL, statusLabel, type Status } from "@/lib/orderState";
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
          return (
            <div className="line open" key={o.id}>
              <div className="grow">
                <Link className="cover" href={`/admin/orders/${orderNo(o.id)}`}><strong>{orderNo(o.id)}</strong> ›</Link> <span className="pill">{statusLabel(o.status, !!o.stayFrom)}</span> <span className="pill">{request ? "Request" : o.payment === "paid" ? "Paid" : "Not paid"}</span> {o.needsReview && <span className="pill error">Check this order</span>}
                <div>{o.items.map((i) => `${i.name} × ${i.qty}`).join(", ")} · {request ? "Price to be agreed" : formatNaira(o.totalKobo)}</div>
                <div className="muted">{o.name} · {formatPhone(o.phone)} · {o.stayFrom ? `${niceDay(o.stayFrom)} to ${niceDay(o.stayTo!)}, ${o.guests} guest(s)` : o.method === "pickup" ? "Pickup" : `${o.zoneName}: ${o.address}`}{o.note ? ` · Note: ${o.note}` : ""}</div>
              </div>
              <OrderActions o={o} back="/admin/orders" />
            </div>
          );
        })}
      </section>
    </>
  );
}
