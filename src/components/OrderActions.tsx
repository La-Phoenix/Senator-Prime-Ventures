import { advanceOrder, confirmStayRequest } from "@/app/admin/actions";
import { ConfirmButton } from "./ConfirmButton";
import type { Order } from "@/lib/orders";
import { nextStep, orderNo, statusLabel } from "@/lib/orderState";
import { isRequest } from "@/lib/stays";

/** What the owner can do with an order, on the list and on its own page. */
export function OrderActions({ o, back }: { o: Order; back: string }) {
  const request = isRequest(o), stay = !!o.stayFrom;
  const next = o.payment === "paid" || (request && o.stockHeld) ? nextStep(o.status) : undefined;
  const hidden = <><input type="hidden" name="id" value={o.id} /><input type="hidden" name="back" value={back} /></>;
  return (
    <>
      <a className="ghost" href={`https://wa.me/${o.phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
      {request && o.status === "new" && <form action={confirmStayRequest}>{hidden}<button className="btn">Confirm and close these nights</button></form>}
      {next && <form action={advanceOrder}>{hidden}<input type="hidden" name="to" value={next} /><button className="btn">Mark {statusLabel(next, stay).toLowerCase()}</button></form>}
      {o.status !== "cancelled" && o.status !== "delivered" && <form action={advanceOrder}>{hidden}<input type="hidden" name="to" value="cancelled" /><ConfirmButton question={`Cancel ${orderNo(o.id)}? Any refund must be made in Paystack.`}>Cancel</ConfirmButton></form>}
    </>
  );
}
