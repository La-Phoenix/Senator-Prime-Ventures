import { formatNaira } from "./money";
import { orderNo } from "./orderState";
import type { Order } from "./orders";
import { formatPhone } from "./phone";
import { niceDay, nightsBetween } from "./stayDates";

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Lagos" });
type Item = { name: string; qty: number; unitKobo: number };

/** Everything a receipt shows, built once so the page, the print view and the image always agree. */
export function receiptData(o: Order & { items: Item[] }) {
  const stay = !!o.stayFrom;
  const nights = stay ? nightsBetween(o.stayFrom!, o.stayTo!) : 0;
  return {
    no: orderNo(o.id), stay, date: when.format(o.paidAt ?? o.createdAt), name: o.name, phone: formatPhone(o.phone), reference: o.reference,
    lines: o.items.map((i) => ({ name: i.name, detail: stay && i.name !== "Caution deposit" ? `${i.qty} night${i.qty > 1 ? "s" : ""} × ${formatNaira(i.unitKobo)}` : `${i.qty} × ${formatNaira(i.unitKobo)}`, total: formatNaira(i.unitKobo * i.qty) })),
    sums: (stay ? [] : [["Subtotal", formatNaira(o.subtotalKobo)], [o.method === "pickup" ? "Pickup" : `Delivery (${o.zoneName})`, o.deliveryKobo ? formatNaira(o.deliveryKobo) : "Free"]]) as [string, string][],
    total: formatNaira(o.totalKobo),
    facts: (stay
      ? [["Check-in", niceDay(o.stayFrom!)], ["Check-out", niceDay(o.stayTo!)], ["Stay", `${nights} night${nights > 1 ? "s" : ""}, ${o.guests} guest${o.guests === 1 ? "" : "s"}`]]
      : [[o.method === "pickup" ? "Collection" : "Delivering to", o.method === "pickup" ? "Pickup" : o.address]]) as [string, string][],
  };
}
export type ReceiptData = ReturnType<typeof receiptData>;
